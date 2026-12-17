// Demo mode: PairPlay as if it were live, with no wallet, testnet or IPFS needed.
// A pretend wallet and an in-browser copy of the PairPlay contract that follows the
// same rules as contracts/PairPlay.sol (roles, pending -> approved, tips, reports).
// State is kept in localStorage, so tips and uploads stick around between visits.
// Add ?live to the URL to use MetaMask and the real Sepolia contract instead.
import { ethers } from "ethers";

export const DEMO_MODE =
  typeof window !== "undefined" && !new URLSearchParams(window.location.search).has("live");

const KEY = "pairplay-demo-v2";
const ME = "0xA7a5D3e1b2C4f60718293aBcDeF0123456789aB1";
const CREATORS = {
  ayanne: "0x5e1A9c3B7d2E4f6a8B0c1D2e3F4a5B6c7D8e9F01",
  mathcat: "0x9B3c4D5e6F708192A3b4C5d6E7f8091a2B3c4D52",
  pixelpusher: "0x2C4d6E8f0A1b3C5d7E9f1A2b3C4d5E6f7A8b9C03",
  retrodev: "0x7D8e9F0a1B2c3D4e5F6a7B8c9D0e1F2a3B4c5D64",
  newcreator: "0x4E5f6A7b8C9d0E1f2A3b4C5d6E7f8A9b0C1d2E85",
};

// sample clips shipped with the demo (media/), keyed by a made-up IPFS CID
const SEED_MEDIA = {
  bafybeiy2kcountdown99a: "y2k",
  bafybeimandelzoom3p9v1: "mandel",
  bafybeigameoflife5r8m2: "life",
  bafybeicampussunset1t6: "sunset",
  bafybeinewfamilypc98bx: "new-computer",
  bafybeidialup2001scrch: "dialup",
  bafybeifirstupload0a1b: "first-upload",
};
const uploaded = new Map(); // CIDs of files uploaded this session -> blob: URLs

const wei = (eth) => ethers.parseEther(String(eth)).toString();

function seed() {
  const v = (id, who, title, cid, status, reports, tipsEth) => ({
    id, creator: CREATORS[who], title, ipfsHash: cid, status, reportCount: reports, tipBalance: wei(tipsEth),
  });
  return {
    admin: ME,
    roles: { [ME]: 3, [CREATORS.mathcat]: 1, [CREATORS.pixelpusher]: 1, [CREATORS.retrodev]: 1, [CREATORS.newcreator]: 1, [CREATORS.ayanne]: 1 },
    creators: {
      [ME]: { isRegistered: true, totalEarned: wei("0.042") },
      [CREATORS.ayanne]: { isRegistered: true, totalEarned: wei("0.09") },
    },
    videos: [
      v(1, "ayanne", "New Year’s Eve 1999, counting down to Y2K!!", "bafybeiy2kcountdown99a", 1, 0, "0.065"),
      v(2, "mathcat", "Mandelbrot zoom, 8 seconds of infinity", "bafybeimandelzoom3p9v1", 1, 0, "0.031"),
      v(3, "pixelpusher", "Conway Game of Life speedrun", "bafybeigameoflife5r8m2", 1, 1, "0.12"),
      v(4, "ayanne", "Campus sunset timelapse", "bafybeicampussunset1t6", 1, 0, "0.025"),
      v(5, "pixelpusher", "Unboxing our new family computer (1998)", "bafybeinewfamilypc98bx", 1, 2, "0.008"),
      v(6, "retrodev", "Dial-up sound, for the kids who missed it (2001)", "bafybeidialup2001scrch", 1, 0, "0.054"),
      v(7, "newcreator", "my first upload!! testing 1 2 3", "bafybeifirstupload0a1b", 0, 0, "0"),
    ],
  };
}

let state = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && Array.isArray(s.videos)) return s;
  } catch { /* fall through */ }
  return seed();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
}
export function resetDemo() {
  state = seed();
  save();
}

// playable URL for a video's IPFS hash: the shipped clip, an upload from this visit, or a gateway
export function demoMediaUrl(hash) {
  if (!hash) return null;
  if (uploaded.has(hash)) return uploaded.get(hash);
  if (SEED_MEDIA[hash]) return `./media/${SEED_MEDIA[hash]}.mp4`;
  return null;
}
export function demoThumbUrl(hash) {
  return SEED_MEDIA[hash] ? `./media/${SEED_MEDIA[hash]}.jpg` : null;
}

// "uploading to IPFS": keep the file in the browser and hand back a CID-looking id
export async function demoUploadToIPFS(file) {
  await sleep(900);
  const cid = "bafybei" + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 8);
  uploaded.set(cid, URL.createObjectURL(file));
  return cid;
}

export async function demoConnectWallet() {
  await sleep(500);
  return { address: ME, chainId: 11155111, networkName: "sepolia (demo)" };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => { const e = new Error(`execution reverted: "${msg}"`); e.shortMessage = msg; throw e; };
const roleOf = (a) => Number(state.roles[a] || state.roles[ethers.isAddress(String(a).toLowerCase()) ? ethers.getAddress(String(a).toLowerCase()) : a] || 0);
const getVideo = (id) => {
  const v = state.videos.find((x) => x.id === Number(id));
  if (!v) fail("Video does not exist");
  return v;
};
const onlyModerator = () => { if (roleOf(ME) < 2) fail("Only moderator or admin can do this"); };
const toInfo = (v) => ({ ...v, tipBalance: BigInt(v.tipBalance) });

// a "transaction": waits like a block confirmation, then applies the change
function tx(apply) {
  return (async () => {
    await sleep(350);
    apply();
    save();
    const hash = "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
    return { hash, wait: async () => { await sleep(700); return { hash, status: 1 }; } };
  })();
}

// the same methods App.jsx calls on an ethers Contract
export const demoContract = {
  admin: async () => state.admin,
  videoCount: async () => BigInt(state.videos.length),
  roles: async (a) => BigInt(roleOf(a)),
  getMyProfile: async () => {
    const p = state.creators[ME] || { isRegistered: false, totalEarned: "0" };
    return { isRegistered: p.isRegistered, totalEarned: BigInt(p.totalEarned) };
  },
  getVideoInfo: async (id) => toInfo(getVideo(id)),
  getReportedVideos: async () => { onlyModerator(); return state.videos.filter((v) => v.reportCount > 0).map((v) => BigInt(v.id)); },

  registerCreator: () => tx(() => {
    if (state.creators[ME]?.isRegistered) fail("Already registered");
    state.creators[ME] = { isRegistered: true, totalEarned: "0" };
    if (roleOf(ME) < 1) state.roles[ME] = 1;
  }),
  uploadVideo: (title, ipfsHash) => tx(() => {
    if (!state.creators[ME]?.isRegistered) fail("You must be a registered creator");
    if (state.videos.some((v) => v.ipfsHash === ipfsHash)) fail("Duplicate content detected");
    state.videos.push({ id: state.videos.length + 1, creator: ME, title, ipfsHash, status: 0, reportCount: 0, tipBalance: "0" });
  }),
  approveContent: (id) => tx(() => { onlyModerator(); const v = getVideo(id); if (v.status !== 0) fail("Video is not pending"); v.status = 1; }),
  rejectContent: (id) => tx(() => { onlyModerator(); const v = getVideo(id); if (v.status !== 0) fail("Video is not pending"); v.status = 2; }),
  reportVideo: (id) => tx(() => { const v = getVideo(id); if (v.status !== 1) fail("Can only report approved videos"); v.reportCount += 1; }),
  removeVideo: (id) => tx(() => { onlyModerator(); const v = getVideo(id); if (v.status === 3) fail("Already removed"); v.status = 3; }),
  tipCreator: (id, opts) => tx(() => {
    const v = getVideo(id);
    if (v.status !== 1) fail("Can only tip approved videos");
    const value = BigInt(opts?.value || 0);
    if (value <= 0n) fail("Tip must be greater than 0");
    v.tipBalance = (BigInt(v.tipBalance) + value).toString();
    const c = state.creators[v.creator] || (state.creators[v.creator] = { isRegistered: true, totalEarned: "0" });
    c.totalEarned = (BigInt(c.totalEarned) + value).toString();
  }),
  withdrawTips: () => tx(() => {
    const c = state.creators[ME];
    if (!c?.isRegistered) fail("You must be a registered creator");
    if (BigInt(c.totalEarned) <= 0n) fail("Nothing to withdraw");
    c.totalEarned = "0";
  }),
  assignRole: (user, role) => tx(() => {
    if (roleOf(ME) !== 3) fail("Only admin can do this");
    if (Number(role) === 3) fail("Cannot assign admin role");
    const addr = String(user || "").toLowerCase();
    if (!ethers.isAddress(addr)) fail("Invalid address");
    state.roles[ethers.getAddress(addr)] = Number(role);
  }),
};
