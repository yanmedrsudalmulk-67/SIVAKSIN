import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapVaccineToApiik,
  extractOnlineId,
  normalizeReportNumbers,
  extractLivewirePageMeta,
  parseLivewireUpdateResponse,
  createDailyReportInApiik,
  createDailyReportsBatchInApiik,
  updateDailyReportInApiik,
  pushDailyReportToApiik,
  pushDailyReportsBatchToApiik,
} from '../server/apiikService.js';

function encodeAttr(obj) {
  return JSON.stringify(obj)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');
}

function makeCreatePageHtml(dateStr = '2026-12-01') {
  const snap = {
    data: {
      data: [{
        tgl_pelaporan: `${dateStr} 09:00:00`,
        id_user: 477,
        jenis_vaksin: [[], { s: 'arr' }],
      }, { s: 'arr' }],
    },
    memo: {
      id: 'createComp1',
      name: 'app.filament.resources.laporan-penggunaan-icv-resource.pages.create-laporan-penggunaan-icv',
      path: 'laporan-penggunaan-icv/create',
      method: 'GET',
      errors: [],
    },
    checksum: 'abc123',
  };
  return `
    <html>
      <head><meta name="csrf-token" content="csrf-create-123"></head>
      <body>
        <div wire:snapshot="${encodeAttr(snap)}">
          <input x-ref="minDate" type="hidden" value="${dateStr} 00:00:00" />
          <input x-ref="maxDate" type="hidden" value="${dateStr} 23:59:59" />
        </div>
      </body>
    </html>
  `;
}

function makeEditPageHtml(onlineId = '250235', apiikVaccineId = 2, dateStr = '2026-12-01') {
  const snap = {
    data: {
      data: [{
        id: Number(onlineId),
        id_user: 477,
        id_jenis_vaksin: apiikVaccineId,
        tgl_pelaporan: `${dateStr} 08:16:52`,
        jml_terbit_icv: 0,
        sisa_icv: 18,
        jml_guna_vaksin: 0,
        sisa_vaksin: 16,
        keterangan: null,
        jenis_vaksin: [[apiikVaccineId], { s: 'arr' }],
        data: [{
          [String(apiikVaccineId)]: [{
            jml_terbit_icv: 0,
            sisa_icv: 18,
            jml_guna_vaksin: 0,
            sisa_vaksin: 16,
            keterangan: null,
          }, { s: 'arr' }],
        }, { s: 'arr' }],
      }, { s: 'arr' }],
    },
    memo: {
      id: 'editComp1',
      name: 'app.filament.resources.laporan-penggunaan-icv-resource.pages.edit-laporan-penggunaan-icv',
      path: `laporan-penggunaan-icv/${onlineId}/edit`,
      method: 'GET',
      errors: [],
    },
    checksum: 'def456',
  };
  return `
    <html>
      <head><meta name="csrf-token" content="csrf-edit-456"></head>
      <body>
        <div wire:snapshot="${encodeAttr(snap)}">
          <input x-ref="minDate" type="hidden" value="2026-12-01 00:00:00" />
          <input x-ref="maxDate" type="hidden" value="2026-12-01 23:59:59" />
        </div>
      </body>
    </html>
  `;
}

test('mapVaccineToApiik maps Meningitis, Polio, Influenza, and other APIIK vaccines accurately', () => {
  assert.deepEqual(mapVaccineToApiik('v1', 'Vaksin Meningitis'), {
    apiikId: '2',
    canonicalName: 'Meningitis Polysakarida',
    localId: 'v1',
  });
  assert.deepEqual(mapVaccineToApiik('v2', 'Vaksin Polio'), {
    apiikId: '4',
    canonicalName: 'Polio Injeksi (IPV)',
    localId: 'v2',
  });
  assert.deepEqual(mapVaccineToApiik('v3', 'Vaksin Influenza'), {
    apiikId: '11',
    canonicalName: 'Influenza',
    localId: 'v3',
  });
  assert.equal(mapVaccineToApiik('', 'Meningitis Conjugate').apiikId, '3');
  assert.equal(mapVaccineToApiik('11', '').canonicalName, 'Influenza');
});

test('extractOnlineId extracts numeric APIIK IDs and ignores local temporary IDs', () => {
  assert.equal(extractOnlineId({ online_id: '250235' }), '250235');
  assert.equal(extractOnlineId({ id: 'rep_250237' }), '250237');
  assert.equal(extractOnlineId({ id: 'rep_1796125224_a9bc' }), null);
  assert.equal(extractOnlineId({}), null);
});

test('normalizeReportNumbers clamps invalid/negative values and trims notes', () => {
  assert.deepEqual(
    normalizeReportNumbers({ icv_issued: '3', vaccine_used: -2, icv_remaining: 15.8, vaccine_remaining: 'abc', notes: '  Uji  ' }),
    { icv_issued: 3, vaccine_used: 0, icv_remaining: 15, vaccine_remaining: 0, notes: 'Uji' }
  );
});

test('extractLivewirePageMeta skips notifications snapshot and reads csrf + minDate/maxDate', () => {
  const html = makeCreatePageHtml('2026-12-01');
  const meta = extractLivewirePageMeta(html, 'create-laporan-penggunaan-icv');
  assert.equal(meta.csrfToken, 'csrf-create-123');
  assert.equal(meta.minDate, '2026-12-01 00:00:00');
  assert.equal(meta.maxDate, '2026-12-01 23:59:59');
  assert.equal(meta.snapshotObj.memo.id, 'createComp1');
});

test('parseLivewireUpdateResponse extracts Laravel validation errors cleanly', () => {
  const raw = JSON.stringify({
    components: [{
      snapshot: JSON.stringify({
        memo: {
          errors: {
            'data.data.11.keterangan': ['Kolom keterangan wajib diisi bila jumlah berbeda.'],
          },
        },
      }),
      effects: {},
    }],
  });
  const parsed = parseLivewireUpdateResponse(raw, 200);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.errorMessages.length, 1);
  assert.match(parsed.errorMessages[0], /keterangan wajib diisi/i);
});

test('createDailyReportInApiik executes 3-step Livewire sequence and parses redirect online_id', async () => {
  const callsLog = [];
  const fakeHttp = async (url, opts = {}) => {
    callsLog.push({ url, method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null });
    if (url.endsWith('/laporan-penggunaan-icv/create')) {
      return { statusCode: 200, headers: {}, body: makeCreatePageHtml('2026-12-01') };
    }
    const reqPayload = JSON.parse(opts.body);
    const comp = reqPayload.components[0];
    if (comp.calls.length === 0) {
      return {
        statusCode: 200,
        headers: {},
        body: JSON.stringify({
          components: [{
            snapshot: comp.snapshot,
            effects: { html: '<form></form>' },
          }],
        }),
      };
    }
    // Step 3: create call
    return {
      statusCode: 200,
      headers: {},
      body: JSON.stringify({
        components: [{
          snapshot: comp.snapshot,
          effects: { redirect: 'https://apiik.bkkbandung.net/laporan-penggunaan-icv/250999/edit' },
        }],
      }),
    };
  };

  const res = await createDailyReportInApiik(
    {
      date: '2026-12-01',
      vaccine_id: 'v3',
      vaccine_name: 'Vaksin Influenza',
      icv_issued: 0,
      vaccine_used: 2,
      icv_remaining: 18,
      vaccine_remaining: 9,
      notes: 'Influenza tanpa penerbitan E-ICV',
    },
    {
      httpRequest: fakeHttp,
      authenticateFn: async () => ({ cookies: 'session=ok', csrfToken: 'csrf-init' }),
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.action, 'created');
  assert.equal(res.online_id, '250999');
  assert.equal(res.apiikVaccineId, '11');
  assert.equal(callsLog.length, 4); // GET create + 3 POST livewire updates
  assert.deepEqual(callsLog[1].body.components[0].updates, { 'data.jenis_vaksin': ['11'] });
  assert.deepEqual(callsLog[2].body.components[0].updates, {
    'data.data.11.jml_terbit_icv': '0',
    'data.data.11.jml_guna_vaksin': '2',
    'data.data.11.sisa_icv': '18',
    'data.data.11.sisa_vaksin': '9',
  });
  assert.deepEqual(callsLog[3].body.components[0].updates, {
    'data.data.11.keterangan': 'Influenza tanpa penerbitan E-ICV',
  });
  assert.deepEqual(callsLog[3].body.components[0].calls, [{ path: '', method: 'create', params: [] }]);
});

test('createDailyReportInApiik blocks dates outside APIIK minDate..maxDate before mutating', async () => {
  let postCalled = false;
  const fakeHttp = async (url, opts = {}) => {
    if ((opts.method || 'GET') === 'POST') postCalled = true;
    return { statusCode: 200, headers: {}, body: makeCreatePageHtml('2026-12-01') };
  };

  const res = await createDailyReportInApiik(
    { date: '2026-11-20', vaccine_id: 'v1', icv_issued: 1, vaccine_used: 1, icv_remaining: 17, vaccine_remaining: 15 },
    {
      httpRequest: fakeHttp,
      authenticateFn: async () => ({ cookies: 'session=ok', csrfToken: 'csrf-init' }),
    }
  );

  assert.equal(res.ok, false);
  assert.equal(res.validationError, true);
  assert.equal(res.status, 422);
  assert.equal(postCalled, false);
});

test('updateDailyReportInApiik executes 2-step Livewire edit sequence and calls save', async () => {
  const callsLog = [];
  const fakeHttp = async (url, opts = {}) => {
    callsLog.push({ url, method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null });
    if (url.endsWith('/laporan-penggunaan-icv/250236/edit')) {
      return { statusCode: 200, headers: {}, body: makeEditPageHtml('250236', 4, '2026-12-01') };
    }
    const reqPayload = JSON.parse(opts.body);
    return {
      statusCode: 200,
      headers: {},
      body: JSON.stringify({
        components: [{
          snapshot: reqPayload.components[0].snapshot,
          effects: {},
        }],
      }),
    };
  };

  const res = await pushDailyReportToApiik(
    {
      id: 'rep_250236',
      online_id: '250236',
      date: '2026-12-01',
      vaccine_id: 'v2',
      vaccine_name: 'Polio Injeksi (IPV)',
      icv_issued: 3,
      vaccine_used: 3,
      icv_remaining: 15,
      vaccine_remaining: 52,
      notes: '',
    },
    {
      httpRequest: fakeHttp,
      authenticateFn: async () => ({ cookies: 'session=ok', csrfToken: 'csrf-init' }),
      skipPostSync: true,
      skipLocalLookup: true,
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.action, 'updated');
  assert.equal(res.online_id, '250236');
  assert.equal(callsLog.length, 3); // GET edit + 2 POST livewire updates
  assert.deepEqual(callsLog[1].body.components[0].updates, {
    'data.data.4.jml_terbit_icv': '3',
    'data.data.4.jml_guna_vaksin': '3',
    'data.data.4.sisa_icv': '15',
    'data.data.4.sisa_vaksin': '52',
  });
  assert.deepEqual(callsLog[2].body.components[0].calls, [{ path: '', method: 'save', params: [] }]);
});

test('createDailyReportsBatchInApiik submits multiple vaccines in a single Livewire create sequence', async () => {
  const callsLog = [];
  const fakeHttp = async (url, opts = {}) => {
    callsLog.push({ url, method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null });
    if (url.endsWith('/laporan-penggunaan-icv/create')) {
      return { statusCode: 200, headers: {}, body: makeCreatePageHtml('2026-12-02') };
    }
    const reqPayload = JSON.parse(opts.body);
    const comp = reqPayload.components[0];
    return {
      statusCode: 200,
      headers: {},
      body: JSON.stringify({
        components: [{
          snapshot: comp.snapshot,
          effects: comp.calls.length > 0 ? { redirect: 'https://apiik.bkkbandung.net/laporan-penggunaan-icv' } : {},
        }],
      }),
    };
  };

  const res = await createDailyReportsBatchInApiik(
    [
      {
        date: '2026-12-02',
        vaccine_id: 'v1',
        vaccine_name: 'Meningitis Polysakarida',
        icv_issued: 2,
        vaccine_used: 2,
        icv_remaining: 16,
        vaccine_remaining: 14,
        notes: '',
      },
      {
        date: '2026-12-02',
        vaccine_id: 'v2',
        vaccine_name: 'Polio Injeksi (IPV)',
        icv_issued: 0,
        vaccine_used: 3,
        icv_remaining: 16,
        vaccine_remaining: 50,
        notes: 'Polio tanpa cetak e-ICV baru',
      },
    ],
    {
      httpRequest: fakeHttp,
      authenticateFn: async () => ({ cookies: 'session=ok', csrfToken: 'csrf-init' }),
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.action, 'created');
  assert.equal(res.count, 2);
  assert.deepEqual(res.apiikVaccineIds, ['2', '4']);
  assert.equal(callsLog.length, 4); // 1 GET create + 3 POST livewire updates for BOTH vaccines together
  assert.deepEqual(callsLog[1].body.components[0].updates, {
    'data.jenis_vaksin': ['2', '4'],
  });
  assert.deepEqual(callsLog[2].body.components[0].updates, {
    'data.data.2.jml_terbit_icv': '2',
    'data.data.2.jml_guna_vaksin': '2',
    'data.data.2.sisa_icv': '16',
    'data.data.2.sisa_vaksin': '14',
    'data.data.4.jml_terbit_icv': '0',
    'data.data.4.jml_guna_vaksin': '3',
    'data.data.4.sisa_icv': '16',
    'data.data.4.sisa_vaksin': '50',
  });
  assert.deepEqual(callsLog[3].body.components[0].updates, {
    'data.data.4.keterangan': 'Polio tanpa cetak e-ICV baru',
  });
  assert.deepEqual(callsLog[3].body.components[0].calls, [{ path: '', method: 'create', params: [] }]);
});

test('pushDailyReportsBatchToApiik authenticates once and handles mixed create + update', async () => {
  let authCalls = 0;
  const fakeHttp = async (url, opts = {}) => {
    if (url.endsWith('/laporan-penggunaan-icv/create')) {
      return { statusCode: 200, headers: {}, body: makeCreatePageHtml('2026-12-02') };
    }
    if (url.endsWith('/laporan-penggunaan-icv/250658/edit')) {
      return { statusCode: 200, headers: {}, body: makeEditPageHtml('250658', 2, '2026-12-02') };
    }
    const reqPayload = JSON.parse(opts.body);
    return {
      statusCode: 200,
      headers: {},
      body: JSON.stringify({
        components: [{ snapshot: reqPayload.components[0].snapshot, effects: {} }],
      }),
    };
  };

  const res = await pushDailyReportsBatchToApiik(
    [
      {
        id: 'rep_250658',
        online_id: '250658',
        date: '2026-12-02',
        vaccine_id: 'v1',
        vaccine_name: 'Meningitis Polysakarida',
        icv_issued: 1,
        vaccine_used: 1,
        icv_remaining: 17,
        vaccine_remaining: 15,
      },
      {
        date: '2026-12-02',
        vaccine_id: 'v2',
        vaccine_name: 'Polio Injeksi (IPV)',
        icv_issued: 1,
        vaccine_used: 1,
        icv_remaining: 17,
        vaccine_remaining: 54,
      },
    ],
    {
      httpRequest: fakeHttp,
      authenticateFn: async () => {
        authCalls++;
        return { cookies: 'session=ok', csrfToken: 'csrf-init' };
      },
      skipPostSync: true,
      skipLocalLookup: true,
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.action, 'mixed');
  assert.equal(res.createdCount, 1);
  assert.equal(res.updatedCount, 1);
  assert.equal(authCalls, 1);
});
