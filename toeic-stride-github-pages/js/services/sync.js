import { mergeStates, saveState } from './storage.js';

const SYNC_CFG_KEY = 'toeic_stride_gist_cfg_v1';
const GIST_FILENAME = 'toeic-stride-sync.json';

export function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CFG_KEY);
    if (!raw) return { token: '', gistId: '', autoSync: true, lastSyncAt: 0 };
    return { autoSync: true, lastSyncAt: 0, ...JSON.parse(raw) };
  } catch {
    return { token: '', gistId: '', autoSync: true, lastSyncAt: 0 };
  }
}

export function saveSyncConfig(cfg) {
  try {
    localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function clearSyncConfig() {
  try {
    localStorage.removeItem(SYNC_CFG_KEY);
  } catch {
    // Ignore private mode restrictions
  }
}

function getHeaders(token) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

/**
 * Automatically searches the user's private/secret Gists for an existing `toeic-stride-sync.json`
 * so on Phone or Tablet they only need to enter their Token!
 */
export async function discoverExistingGist(token) {
  const res = await fetch('https://api.github.com/gists?per_page=50', {
    method: 'GET',
    headers: getHeaders(token)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub 驗證失敗 (${res.status})：請確認 Token 是否正確且勾選 gist 權限。${errText ? '' : ''}`);
  }
  const gists = await res.json();
  const match = gists.find((g) => g.files && g.files[GIST_FILENAME]);
  return match ? match.id : null;
}

export async function createNewSyncGist(token, state) {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      ...getHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      description: 'TOEIC Stride 多益實戰研習室 — 跨裝置學習進度雲端同步檔',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2)
        }
      }
    })
  });
  if (!res.ok) {
    throw new Error(`無法建立雲端同步 Gist (${res.status})，請確認 Token 具備 gist 讀寫權限。`);
  }
  const data = await res.json();
  return data.id;
}

export async function syncWithCloud(localState, customCfg = null) {
  const cfg = customCfg || loadSyncConfig();
  const token = (cfg.token || '').trim();
  if (!token) {
    throw new Error('請先輸入 GitHub Personal Access Token（僅需 gist 權限）。');
  }

  let gistId = (cfg.gistId || '').trim();

  // 1. Auto-discover existing sync Gist if gistId not provided
  if (!gistId) {
    gistId = await discoverExistingGist(token);
  }

  // 2. If still none, create a brand-new private Gist
  if (!gistId) {
    const newId = await createNewSyncGist(token, localState);
    const updatedCfg = { ...cfg, token, gistId: newId, lastSyncAt: Date.now() };
    saveSyncConfig(updatedCfg);
    return { state: localState, gistId: newId, createdNew: true };
  }

  // 3. Fetch remote Gist content
  const getRes = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'GET',
    headers: getHeaders(token)
  });

  if (!getRes.ok) {
    throw new Error(`讀取雲端 Gist 失敗 (${getRes.status})，請檢查 Gist ID 或網路連線。`);
  }

  const gistData = await getRes.json();
  const fileObj = gistData.files && gistData.files[GIST_FILENAME];
  let mergedState = localState;

  if (fileObj && fileObj.content) {
    try {
      const remoteState = JSON.parse(fileObj.content);
      mergedState = mergeStates(localState, remoteState);
    } catch (e) {
      console.warn('Remote gist JSON parse warning, overwriting with local:', e);
    }
  }

  // 4. Save merged state locally and push back to Gist
  saveState(mergedState);

  const patchRes = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'PATCH',
    headers: {
      ...getHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(mergedState, null, 2)
        }
      }
    })
  });

  if (!patchRes.ok) {
    throw new Error(`回寫雲端 Gist 失敗 (${patchRes.status})。`);
  }

  const updatedCfg = { ...cfg, token, gistId, lastSyncAt: Date.now() };
  saveSyncConfig(updatedCfg);
  return { state: mergedState, gistId, createdNew: false };
}

/**
 * Overwrites the remote GitHub Gist directly with `state` (used when user explicitly clears data)
 */
export async function overwriteCloudGist(state, customCfg = null) {
  const cfg = customCfg || loadSyncConfig();
  const token = (cfg.token || '').trim();
  const gistId = (cfg.gistId || '').trim();
  if (!token || !gistId) return false;

  const patchRes = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'PATCH',
    headers: {
      ...getHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2)
        }
      }
    })
  });

  if (!patchRes.ok) {
    throw new Error(`覆寫雲端備份失敗 (${patchRes.status})`);
  }

  saveSyncConfig({ ...cfg, lastSyncAt: Date.now() });
  return true;
}
