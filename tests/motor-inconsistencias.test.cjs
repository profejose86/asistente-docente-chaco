const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

const folder = path.join(__dirname, 'Perfiles');
const files = fs.readdirSync(folder).filter(name => name.endsWith('.json')).sort();
const profiles = files.map(name => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')));
const hashes = () => files.map(name => crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, name))).digest('hex'));

const REQUIRED_KEYS = [
  'id', 'code', 'severity', 'status', 'title', 'message', 'source',
  'institutionId', 'entryId', 'fieldId', 'formId', 'ruleId',
  'reviewable', 'canContinueEditing', 'blocksFinalization'
];

test('Etapa 2: motor central de inconsistencias (contrato, F01-F04, estados, filtros, bloqueos y respaldos)', { timeout: 180000 }, async t => {
  const beforeHashes = hashes();
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.ADC_CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    headless: true
  });

  try {
    const context = await browser.newContext();
    await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`);
    await page.waitForFunction(() => Boolean(window.adcInconsistencies && window.adcGuidedValidation?.inconsistencies && window.adcDJ01Conflicts?.getAll && window.adcDJ01Guide?.getIssues));
    await page.evaluate(() => {
      window.testNotices = [];
      window.adcDialogs.alert = async message => { window.testNotices.push(message); };
    });

    async function importProfile(profile) {
      return page.evaluate(async raw => {
        const prior = JSON.stringify(data());
        const store = localStorage.getItem('adc_v08');
        const count = window.testNotices.length;
        const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
        importJSONFile({ target: { files: [new File([text], 'fixture.json', { type: 'application/json' })] } });
        await new Promise((resolve, reject) => {
          let tries = 0;
          const timer = setInterval(() => {
            if (window.testNotices.length > count) { clearInterval(timer); resolve(); }
            else if (++tries > 100) { clearInterval(timer); reject(Error('FileReader sin resultado')); }
          }, 10);
        });
        return {
          notice: window.testNotices.at(-1),
          unchanged: prior === JSON.stringify(data()),
          storeUnchanged: store === localStorage.getItem('adc_v08'),
          lastImport: window.adcInconsistencies.getLastImportResult()
        };
      }, profile);
    }

    await t.test('1. Contrato común y sin PII en identificadores; los 10 perfiles importan e inspeccionan OK', async () => {
      assert.equal(await page.evaluate(() => window.adcInconsistencies === window.adcGuidedValidation.inconsistencies), true);
      for (let i = 0; i < profiles.length; i++) {
        const inspect = await page.evaluate(p => window.adcInconsistencies.inspectBackup(p), profiles[i]);
        assert.equal(inspect.ok, true, `inspectBackup P${i + 1}`);
        assert.equal(inspect.status, 'valid');
        assert.equal(inspect.issues.length, 0);

        const res = await importProfile(profiles[i]);
        assert.match(res.notice, /Respaldo importado/, `import P${i + 1}`);
        assert.equal(res.lastImport, null);

        const check = await page.evaluate(({ p, keys }) => {
          djChosen = {};
          djRender();
          const items = window.adcInconsistencies.getActive();
          const pii = [p.nombre, p.apellidos, p.nombres, p.dni, p.correo, p.perfilDJ?.domicilio]
            .map(v => String(v || '').trim())
            .filter(v => v.length >= 4);
          const badSchema = items.filter(it => keys.some(k => !(k in it)));
          const piiLeaks = [];
          for (const it of items) {
            for (const field of ['id', 'code', 'fieldId', 'ruleId']) {
              const val = String(it[field] || '').toLowerCase();
              for (const token of pii) {
                if (val.includes(token.toLowerCase())) piiLeaks.push({ field, val, token });
              }
            }
          }
          const dupIds = items.length - new Set(items.map(it => it.id)).size;
          return { count: items.length, badSchema, piiLeaks, dupIds };
        }, { p: profiles[i], keys: REQUIRED_KEYS });
        assert.deepEqual(check.badSchema, [], `esquema P${i + 1}`);
        assert.deepEqual(check.piiLeaks, [], `sin PII P${i + 1}`);
        assert.equal(check.dupIds, 0, `IDs únicos P${i + 1}`);
      }
    });

    await t.test('2. F01 vigencia laboral, severidad info y contrato domicilio dj01-p2-domicilio (P09)', async () => {
      await importProfile(profiles[8]); // P09: sin período en e002, sin numeroCalle, sin registro
      await page.evaluate(() => { tab('dj'); djChosen = {}; djRender(); });
      await page.waitForSelector('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
      const result = await page.evaluate(() => {
        const rev = window.adcInconsistencies.revalidate();
        const uncertain = rev.active.filter(it => it.code === 'ENTRY_EMPLOYMENT_UNCERTAIN');
        const infoItems = rev.active.filter(it => it.severity === 'info');
        const dl01Ctx = { institutionId: String(inst[1].id), desde: '2026-12-23', hasta: '2026-12-23', reason: 'Enfermedad o lesión común', pago: 'con' };
        const dl01Uncertain = window.adcInconsistencies.filter({ formId: 'dl01', dl01: dl01Ctx, code: 'DL01_EMPLOYMENT_UNCERTAIN' });
        const dl01Can = window.adcInconsistencies.canFinalize('dl01', dl01Ctx);

        // Vaciar domicilio en Hoja 2 para confirmar contrato fieldId: 'dj01-p2-domicilio'
        const domInput = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
        const prevDom = domInput ? domInput.value : '';
        if (domInput) { domInput.value = ''; domInput.dispatchEvent(new Event('input', { bubbles: true })); }
        const domItems = window.adcInconsistencies.filter({ formId: 'dj01', fieldId: 'dj01-p2-domicilio' });
        if (domInput) { domInput.value = prevDom; domInput.dispatchEvent(new Event('input', { bubbles: true })); }

        return {
          uncertain,
          infoCodes: infoItems.map(x => x.code).sort(),
          infoReviewable: infoItems.some(x => x.reviewable),
          infoBlocking: infoItems.some(x => x.blocksFinalization),
          dl01UncertainCount: dl01Uncertain.length,
          dl01CanFinalize: dl01Can.canFinalize,
          dl01Status: dl01Can.status,
          domItems
        };
      });
      assert.equal(result.uncertain.length, 1);
      assert.equal(result.uncertain[0].severity, 'warning');
      assert.equal(result.uncertain[0].status, 'pending');
      assert.equal(result.uncertain[0].reviewable, true);
      assert.equal(result.uncertain[0].blocksFinalization, false);
      assert.equal(result.uncertain[0].entryId, 'dj-adctest09-e002');
      assert.ok(result.infoCodes.includes('PROFILE_ADDRESS_NUMBER_OPTIONAL'));
      assert.ok(result.infoCodes.includes('PROFILE_REGISTRO_OPTIONAL'));
      assert.equal(result.infoReviewable, false);
      assert.equal(result.infoBlocking, false);
      assert.equal(result.dl01UncertainCount, 1);
      assert.equal(result.dl01CanFinalize, true);
      assert.equal(result.dl01Status, 'review_required');
      assert.equal(result.domItems.length, 1);
      assert.equal(result.domItems[0].fieldId, 'dj01-p2-domicilio');
      assert.equal(result.domItems[0].severity, 'warning');
    });

    await t.test('3. F01 exclusión post-baja en DL-01 (P02/P03/P06)', async () => {
      for (const [idx, instIdx, day] of [[1, 1, '2026-12-22'], [2, 0, '2026-12-21'], [5, 1, '2026-12-17']]) {
        await importProfile(profiles[idx]);
        const res = await page.evaluate(({ instIdx, day }) => {
          const ctx = { institutionId: String(inst[instIdx].id), desde: day, hasta: day, reason: 'Enfermedad o lesión común', pago: 'con' };
          return {
            rows: adcDL01Affected(inst[instIdx], day, day).length,
            can: window.adcInconsistencies.canFinalize('dl01', ctx)
          };
        }, { instIdx, day });
        // P02 inst[1] tiene solo el cargo dado de baja; P03/P06 pueden o no tener otro vigente
        if (res.rows === 0) {
          assert.equal(res.can.canFinalize, false);
          assert.equal(res.can.status, 'blocked');
          assert.ok(res.can.blocking.some(it => it.code === 'DL01_NO_AFFECTED_ENTRIES'));
        } else {
          assert.equal(res.can.blocking.some(it => it.code === 'DL01_NO_AFFECTED_ENTRIES'), false);
        }
      }
    });

    await t.test('4. F02, F03 y F04: error bloqueante, no revisable, transición pending -> resolved y aislamiento por documento', async () => {
      await importProfile(profiles[1]); // P02: 2 instituciones
      const result = await page.evaluate(() => {
        djChosen = {};
        djRender();
        const e0 = inst[0].entries[0];
        const e1 = inst[1].entries[0];
        const originalSchedule0 = e0.schedule[0];
        const originalSchedule1 = e0.schedule[1];
        const originalHasta = e1.djPeriods[0].hasta;
        const originalUid = e1.djUid;

        // Introducir F02 (texto y vacío) en inst[0], F03 (período invertido) en inst[1]
        e0.schedule[0] = 'abc';
        e0.schedule[1] = '';
        e1.djPeriods[0].hasta = '2010-01-01';
        const rev1 = window.adcInconsistencies.revalidate();
        const f02Invalid = rev1.active.find(it => it.code === 'ENTRY_SCHEDULE_INVALID' && it.entryId === e0.djUid);
        const f02Empty = rev1.active.find(it => it.code === 'ENTRY_SCHEDULE_INCOMPLETE' && it.entryId === e0.djUid);
        const f03 = rev1.active.find(it => it.code === 'ENTRY_PERIOD_INVERTED' && it.entryId === e1.djUid);

        // Intentar marcar errores estructurales e info como revisados (debe rechazarse)
        const errConfirm = window.adcInconsistencies.confirmReview(f03.id);
        const infoItem = rev1.active.find(it => it.severity === 'info');
        const infoConfirm = infoItem ? window.adcInconsistencies.confirmReview(infoItem.id) : { ok: false, reason: 'not_found' };

        // Bloqueo dependiente del documento/institución
        const dl01Inst0 = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[0].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });
        const dl01Inst1 = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[1].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });
        const djAll = window.adcInconsistencies.canFinalize('dj01');

        // Deseleccionar inst[0] e inst[1] en DJ-01 verifica que el bloqueo sigue a lo seleccionado
        djChosen[e0.djUid] = false;
        const djWithoutE0 = window.adcInconsistencies.canFinalize('dj01');
        djChosen[e0.djUid] = true;

        // Probar aislamiento DL-01 cuando el error sólo está en otra institución
        e0.schedule[0] = originalSchedule0;
        e0.schedule[1] = originalSchedule1;
        const dl01Inst0Clean = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[0].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });
        const dl01Inst1StillBlocked = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[1].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });

        // Revalidar para verificar transición pending -> resolved de F02
        const rev2 = window.adcInconsistencies.revalidate();
        const f02StillActive = rev2.active.some(it => it.id === f02Invalid.id);
        const f02Resolved = rev2.resolved.find(it => it.id === f02Invalid.id);

        // Corregir F03 y verificar transición a resolved
        e1.djPeriods[0].hasta = originalHasta;
        const rev3 = window.adcInconsistencies.revalidate();
        const f03Resolved = rev3.resolved.find(it => it.id === f03.id);

        // Probar F04: UID duplicado entre dos instituciones bloquea AMBAS en DL-01 y DJ-01
        e1.djUid = e0.djUid;
        const rev4 = window.adcInconsistencies.revalidate();
        const f04 = rev4.active.find(it => it.code === 'ENTRY_DUPLICATE_UID');
        const dl01DupInst0 = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[0].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });
        const dl01DupInst1 = window.adcInconsistencies.canFinalize('dl01', { institutionId: String(inst[1].id), desde: '2026-11-02', hasta: '2026-11-02', reason: 'Enfermedad o lesión común', pago: 'con' });
        e1.djUid = originalUid;
        const rev5 = window.adcInconsistencies.revalidate();

        return {
          hasF02Invalid: Boolean(f02Invalid && f02Invalid.severity === 'error' && f02Invalid.blocksFinalization && !f02Invalid.reviewable),
          hasF02Empty: Boolean(f02Empty && f02Empty.severity === 'error'),
          hasF03: Boolean(f03 && f03.severity === 'error' && f03.blocksFinalization),
          errConfirm,
          infoConfirm,
          dl01Inst0Blocked: !dl01Inst0.canFinalize && dl01Inst0.status === 'blocked',
          dl01Inst1Blocked: !dl01Inst1.canFinalize && dl01Inst1.status === 'blocked',
          djAllBlocked: !djAll.canFinalize && djAll.status === 'blocked',
          djWithoutE0HasF02: djWithoutE0.blocking.some(it => it.code === 'ENTRY_SCHEDULE_INVALID'),
          dl01Inst0Clean: dl01Inst0Clean.canFinalize,
          dl01Inst1StillBlocked: !dl01Inst1StillBlocked.canFinalize,
          f02StillActive,
          f02ResolvedStatus: f02Resolved?.status,
          f02ResolvedBlocking: f02Resolved?.blocksFinalization,
          f03ResolvedStatus: f03Resolved?.status,
          f04Exists: Boolean(f04 && f04.severity === 'error' && f04.blocksFinalization),
          dl01DupInst0Blocked: !dl01DupInst0.canFinalize,
          dl01DupInst1Blocked: !dl01DupInst1.canFinalize,
          f04ClearedAfterFix: !rev5.active.some(it => it.code === 'ENTRY_DUPLICATE_UID')
        };
      });

      assert.equal(result.hasF02Invalid, true);
      assert.equal(result.hasF02Empty, true);
      assert.equal(result.hasF03, true);
      assert.equal(result.errConfirm.ok, false);
      assert.equal(result.errConfirm.reason, 'error_not_reviewable');
      assert.equal(result.infoConfirm.ok, false);
      assert.equal(result.dl01Inst0Blocked, true);
      assert.equal(result.dl01Inst1Blocked, true);
      assert.equal(result.djAllBlocked, true);
      assert.equal(result.djWithoutE0HasF02, false);
      assert.equal(result.dl01Inst0Clean, true);
      assert.equal(result.dl01Inst1StillBlocked, true);
      assert.equal(result.f02StillActive, false);
      assert.equal(result.f02ResolvedStatus, 'resolved');
      assert.equal(result.f02ResolvedBlocking, false);
      assert.equal(result.f03ResolvedStatus, 'resolved');
      assert.equal(result.f04Exists, true);
      assert.equal(result.dl01DupInst0Blocked, true);
      assert.equal(result.dl01DupInst1Blocked, true);
      assert.equal(result.f04ClearedAfterFix, true);
    });

    await t.test('5. Confirmar advertencia sin alterar datos e invalidar al cambiar el dato relacionado (P10)', async () => {
      await importProfile(profiles[9]); // P10: dos superposiciones de 40 min los lunes
      const result = await page.evaluate(() => {
        djChosen = {};
        djRender();
        window.adcInconsistencies.resetState();
        const beforeData = JSON.stringify(data());
        const overlapsBefore = window.adcInconsistencies.filter({ code: 'SCHEDULE_OVERLAP' });
        const target = overlapsBefore[0];

        const confirm = window.adcInconsistencies.confirmReview(target.id);
        const afterConfirmData = JSON.stringify(data());
        const afterConfirmItem = window.adcInconsistencies.getById(target.id);
        const storedReviews = JSON.parse(sessionStorage.getItem(window.adcInconsistencies.STORAGE_KEY) || 'null');
        const ctx = window.adcInconsistencies.getContext(target.id);

        // Modificar el intervalo involucrado manteniendo superposición (cambia fingerprint, conserva id)
        const targetEntry = inst.flatMap(i => i.entries).find(e => e.djUid === target.entryId);
        const idx = Number(target.fieldId.split(':')[3]);
        const prevStart = targetEntry.djIntervals[idx].start;
        const prevEnd = targetEntry.djIntervals[idx].end;
        targetEntry.djIntervals[idx].start = '08:10';
        targetEntry.djIntervals[idx].end = '08:50';
        window.adcInconsistencies.revalidate();
        const afterEditItem = window.adcInconsistencies.getById(target.id);

        // Restaurar horario original y verificar que también invalida si se cambia de cuenta
        targetEntry.djIntervals[idx].start = prevStart;
        targetEntry.djIntervals[idx].end = prevEnd;
        window.adcInconsistencies.revalidate();
        window.adcInconsistencies.confirmReview(target.id);
        window.dispatchEvent(new Event('adc:account-locked'));
        const afterLockItem = window.adcInconsistencies.getById(target.id);

        // Verificar que nunca se persisten alertas derivables en localStorage
        const hasDerivedStorage = Object.keys(localStorage).some(k => k.includes('inconsistenc'));

        return {
          overlapCount: overlapsBefore.length,
          confirmOk: confirm.ok,
          confirmStatus: confirm.item?.status,
          dataUnchanged: beforeData === afterConfirmData,
          afterConfirmStatus: afterConfirmItem?.status,
          hasSessionTtl: Boolean(storedReviews?.items?.[target.id]?.expiresAt > Date.now()),
          ctxHasLocation: Boolean(ctx?.location?.fieldId && ctx?.location?.ruleId && ctx?.review?.reviewed === true),
          sameIdAfterEdit: Boolean(afterEditItem && afterEditItem.id === target.id),
          invalidatedAfterEdit: afterEditItem?.status === 'pending',
          clearedAfterLock: afterLockItem?.status === 'pending',
          hasDerivedStorage
        };
      });

      assert.equal(result.overlapCount, 2);
      assert.equal(result.confirmOk, true);
      assert.equal(result.confirmStatus, 'reviewed');
      assert.equal(result.dataUnchanged, true);
      assert.equal(result.afterConfirmStatus, 'reviewed');
      assert.equal(result.hasSessionTtl, true);
      assert.equal(result.ctxHasLocation, true);
      assert.equal(result.sameIdAfterEdit, true);
      assert.equal(result.invalidatedAfterEdit, true);
      assert.equal(result.clearedAfterLock, true);
      assert.equal(result.hasDerivedStorage, false);
    });

    await t.test('6. Filtros, agrupaciones y contadores; sin duplicación en adcDJ01Conflicts / adcDJ01Guide', async () => {
      await importProfile(profiles[9]); // P10
      const result = await page.evaluate(() => {
        djChosen = {};
        djRender();
        const active = window.adcInconsistencies.getActive();
        const bySev = window.adcInconsistencies.groupBy('severity');
        const byInst = window.adcInconsistencies.groupBy('institution');
        const byForm = window.adcInconsistencies.groupBy('form');
        const byRelated = window.adcInconsistencies.groupBy('related');
        const counts = window.adcInconsistencies.count();
        const pendingCount = window.adcInconsistencies.countPending();
        const exactDj = window.adcInconsistencies.filter({ formId: 'dj01', exactForm: true });
        const relevantDj = window.adcInconsistencies.filter({ formId: 'dj01' });
        const legacyConflicts = window.adcDJ01Conflicts.getAll();
        const legacyGuide = window.adcDJ01Guide.getIssues();
        return {
          totalMatch: counts.total === active.length,
          sumSev: (bySev.error?.length || 0) + (bySev.warning?.length || 0) + (bySev.info?.length || 0) === counts.total,
          pendingMatch: pendingCount === counts.pending,
          hasInstGroups: Object.keys(byInst).length >= 2,
          hasFormGroups: 'dj01' in byForm,
          hasRelatedGroups: Object.keys(byRelated).length >= 1,
          relevantIncludesShared: relevantDj.length >= exactDj.length,
          legacyConflictsOverlap: legacyConflicts.filter(c => c.type === 'overlap').length,
          legacyGuideHasHoursArray: Array.isArray(legacyGuide.hours)
        };
      });

      assert.equal(result.totalMatch, true);
      assert.equal(result.sumSev, true);
      assert.equal(result.pendingMatch, true);
      assert.equal(result.hasInstGroups, true);
      assert.equal(result.hasFormGroups, true);
      assert.equal(result.hasRelatedGroups, true);
      assert.equal(result.relevantIncludesShared, true);
      assert.equal(result.legacyConflictsOverlap, 2);
      assert.equal(result.legacyGuideHasHoursArray, true);
    });

    await t.test('7. Importación de respaldos inválidos: conserva perfil previo y registra diagnóstico estructurado', async () => {
      await importProfile(profiles[0]);
      const badJson = await importProfile('{no es json');
      assert.equal(badJson.unchanged, true);
      assert.equal(badJson.storeUnchanged, true);
      assert.equal(badJson.lastImport.status, 'blocked');
      assert.equal(badJson.lastImport.preservedPreviousProfile, true);
      assert.equal(badJson.lastImport.issues[0].code, 'BACKUP_JSON_PARSE_ERROR');

      for (const [label, mutate, expectedCode] of [
        ['F02 texto', p => { p.inst[0].entries[0].schedule[0] = 'abc'; }, 'ENTRY_SCHEDULE_INVALID'],
        ['F03 invertido', p => { Object.assign(p.inst[0].entries[0].djPeriods[0], { desde: '2013-03-01', hasta: '2010-01-01', modo: 'fecha' }); }, 'ENTRY_PERIOD_INVERTED'],
        ['F03 inexistente', p => { p.inst[0].entries[0].djPeriods[0].desde = '2026-02-30'; }, 'ENTRY_PERIOD_DATE_INVALID'],
        ['F04 duplicado', p => { p.inst[0].entries.push(structuredClone(p.inst[0].entries[0])); }, 'ENTRY_DUPLICATE_UID']
      ]) {
        const clone = structuredClone(profiles[0]);
        mutate(clone);
        const res = await importProfile(clone);
        assert.equal(res.unchanged, true, `${label} conserva perfil`);
        assert.equal(res.storeUnchanged, true, `${label} conserva almacenamiento`);
        assert.equal(res.lastImport.status, 'blocked', `${label} status blocked`);
        assert.equal(res.lastImport.preservedPreviousProfile, true);
        assert.ok(res.lastImport.issues.some(it => it.code === expectedCode), `${label} código ${expectedCode}`);
      }
    });

    assert.deepEqual(pageErrors, [], 'sin errores de runtime');
    assert.deepEqual(hashes(), beforeHashes, 'los diez JSON originales no se modifican');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
