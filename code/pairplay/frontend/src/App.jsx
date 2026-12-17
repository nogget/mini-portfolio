import { uploadToIPFS } from "./web3/ipfs";
import { useEffect, useMemo, useState, useCallback } from "react";
import { ethers } from "ethers";
import "./App.css";
import { DEMO_MODE, demoMediaUrl, demoThumbUrl, resetDemo } from "./web3/demo";
import { connectWallet, shortenAddress } from "./web3/connect";
import {
  DEFAULT_CONTRACT_ADDRESS,
  ROLE_LABELS,
  ROLE_OPTIONS,
  STATUS_LABELS,
  formatEth,
  getReadContract,
  getWriteContract,
  loadDashboardData,
} from "./web3/pairplay";

/* ── constants ─────────────────────────────────────────── */
const EMPTY_UPLOAD = { title: "", ipfsHash: "", file: null };
const EMPTY_TIP    = { videoId: "", amount: "0.01" };
const EMPTY_REVIEW = { videoId: "" };
const EMPTY_ASSIGN = { address: "", role: "2" };
const EMPTY_LOOKUP = { videoId: "1" };

const getIpfsUrl = (hash) => hash ? (DEMO_MODE ? demoMediaUrl(hash) : `https://ipfs.io/ipfs/${hash}`) : null;
const formatIpfsHash = (hash) => hash ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : "No IPFS hash";

/* ── icons ─────────────────────────────────────────────── */
function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
    </svg>
  );
}

function RefreshIcon({ spinning }) {
  return (
    <em className="spin-icon" style={{ fontStyle: "normal", display: "inline-block" }}>
      {spinning ? "⟳" : "↺"}
    </em>
  );
}

/* ── NowPlayingPanel ───────────────────────────────────── */
function NowPlayingPanel({ video }) {
  const [useIframe, setUseIframe] = useState(false);
  const src = getIpfsUrl(video?.ipfsHash);

  useEffect(() => { setUseIframe(false); }, [video?.id]);

  if (!video) return null;

  return (
    <section className="panel now-playing-panel" style={{ animationDelay: "0.05s" }}>
      <div className="panel-header">
        <span className="eyebrow">Now Playing</span>
        <h3 style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          maxWidth: "100%"
        }}>{video.title}</h3>
      </div>

      <div className="now-playing-embed">
        {src ? (
          useIframe ? (
            <iframe
              src={src}
              title={video.title}
              className="now-playing-iframe"
              allow="autoplay"
            />
          ) : (
            <video
              key={video.id}
              src={src}
              controls
              preload="metadata"
              className="now-playing-video"
              onError={() => setUseIframe(true)}
            />
          )
        ) : (
          <div className="now-playing-placeholder">
            <span className="now-playing-placeholder-icon">▶</span>
            <span>No IPFS content</span>
          </div>
        )}
      </div>

      <div className="now-playing-meta-row">
        <span className="now-playing-chip">#{video.id}</span>
        <span className={`now-playing-chip status-badge status-${video.statusLabel.toLowerCase()}`}>
          {video.statusLabel}
        </span>
        <span className="now-playing-chip">{video.tipBalanceEth} ETH</span>
      </div>

      {src && (
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="secondary-button"
          style={{ fontSize: "0.78rem", padding: "0.55rem 1rem" }}
        >
          {DEMO_MODE ? "Open video ↗" : "Open on IPFS ↗"}
        </a>
      )}
    </section>
  );
}

/* ── VideoCardPreview ──────────────────────────────────── */
function VideoCardPreview({ video, isExpanded, onToggle }) {
  const [useIframe, setUseIframe] = useState(false);
  const src = getIpfsUrl(video?.ipfsHash);

  useEffect(() => { setUseIframe(false); }, [isExpanded]);

  return (
    <div className={`card-preview-area${isExpanded ? " is-expanded" : ""}`} onClick={!isExpanded ? onToggle : undefined}>
      <div className="preview-glow" aria-hidden="true" />
      {isExpanded && src ? (
        <>
          {useIframe ? (
            <iframe
              src={src}
              title={video.title}
              className="card-video-player"
              allow="autoplay"
            />
          ) : (
            <video
              key={`${video.id}-expanded`}
              src={src}
              controls
              autoPlay
              preload="auto"
              className="card-video-player"
              onError={() => setUseIframe(true)}
              onClick={(e) => e.stopPropagation()}
            />
          )}
          <button
            className="card-preview-collapse-btn"
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            title="Collapse preview"
          >
            ✕
          </button>
        </>
      ) : (
        <div className="card-preview-placeholder">
          <div className="preview-frame-lines" aria-hidden="true" />
          <div className="preview-play-btn">▶</div>
          {DEMO_MODE && demoThumbUrl(video?.ipfsHash) && (
            <img className="card-preview-thumb" src={demoThumbUrl(video.ipfsHash)} alt="" loading="lazy" />
          )}
          <span>{src ? "Stream preview" : "No media"}</span>
          <small>{formatIpfsHash(video?.ipfsHash)}</small>
        </div>
      )}
      {src && <span className="preview-ipfs-ribbon">IPFS</span>}
    </div>
  );
}

/* ── App ───────────────────────────────────────────────── */
function App() {
  /* ─ web3 state (unchanged) ─ */
  const [wallet,          setWallet]          = useState(null);
  const [contractAddress, setContractAddress] = useState(DEFAULT_CONTRACT_ADDRESS);
  const [admin,           setAdmin]           = useState("");
  const [roleValue,       setRoleValue]       = useState(0);
  const [videos,          setVideos]          = useState([]);
  const [profile,         setProfile]         = useState(null);
  const [selectedRole,    setSelectedRole]    = useState("viewer");
  const [lookup,          setLookup]          = useState(EMPTY_LOOKUP);
  const [lookupResult,    setLookupResult]    = useState(null);
  const [uploadForm,      setUploadForm]      = useState(EMPTY_UPLOAD);
  const [tipForm,         setTipForm]         = useState(EMPTY_TIP);
  const [reviewForm,      setReviewForm]      = useState(EMPTY_REVIEW);
  const [assignForm,      setAssignForm]      = useState(EMPTY_ASSIGN);
  const [reportedIds,     setReportedIds]     = useState([]);
  const [statusMessage,   setStatusMessage]   = useState(
    DEMO_MODE
      ? "Demo mode: a pretend wallet and an in-browser copy of the contract. Try playing, tipping, uploading and moderating."
      : "Connect your wallet, paste the deployed PairPlay contract address, and click refresh."
  );
  const [isBusy, setIsBusy] = useState(false);

  /* ─ UI-only state ─ */
  const [isDark,          setIsDark]          = useState(true);
  const [videoQueue,      setVideoQueue]      = useState([]);
  const [activeVideo,     setActiveVideo]     = useState(null);
  const [mounted,         setMounted]         = useState(false);
  const [expandedPreview, setExpandedPreview] = useState(null); // card preview

  /* Apply theme to <html> element */
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  }, [isDark]);

  /* Demo mode: connect the pretend wallet right away so the site opens full of videos */
  useEffect(() => {
    if (DEMO_MODE) handleConnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Mount animation trigger */
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  /* ─ derived stats ─ */
  const stats = useMemo(() => {
    const approved = videos.filter((v) => v.status === 1).length;
    const pending  = videos.filter((v) => v.status === 0).length;
    const removed  = videos.filter((v) => v.status === 3).length;
    return { totalVideos: videos.length, approved, pending, removed };
  }, [videos]);

  /* ─ online status ─ */
  const onlineStatus = useMemo(() => {
    if (isBusy)          return { key: "busy",     label: "Processing…" };
    if (videos.length)   return { key: "contract", label: "Contract live" };
    if (wallet?.address) return { key: "wallet",   label: "Wallet connected" };
    return               { key: "offline",  label: "Not connected" };
  }, [isBusy, wallet, videos]);

  /* ─ queue helpers ─ */
  const addToQueue = useCallback((video) => {
    setVideoQueue((q) => q.find((v) => v.id === video.id) ? q : [...q, video]);
  }, []);

  const removeFromQueue = useCallback((id) => {
    setVideoQueue((q) => q.filter((v) => v.id !== id));
    setActiveVideo((prev) => prev?.id === id ? null : prev);
  }, []);

  const setNowPlaying = useCallback((video) => {
    setActiveVideo(video);
    addToQueue(video);
  }, [addToQueue]);

  const playNext = useCallback(() => {
    if (!videoQueue.length) return;
    const idx = activeVideo ? videoQueue.findIndex((v) => v.id === activeVideo.id) : -1;
    const next = videoQueue[(idx + 1) % videoQueue.length];
    if (next) setActiveVideo(next);
  }, [videoQueue, activeVideo]);

  const playPrev = useCallback(() => {
    if (!videoQueue.length) return;
    const idx = activeVideo ? videoQueue.findIndex((v) => v.id === activeVideo.id) : 0;
    const prev = videoQueue[(idx - 1 + videoQueue.length) % videoQueue.length];
    if (prev) setActiveVideo(prev);
  }, [videoQueue, activeVideo]);

  const clearQueue = useCallback(() => {
    setVideoQueue([]);
    setActiveVideo(null);
  }, []);

  const queueProgress = videoQueue.length
    ? ((videoQueue.findIndex((v) => v.id === activeVideo?.id) + 1) / videoQueue.length) * 100
    : 0;

  /* ─ web3 handlers (unchanged) ─ */
  async function refreshDashboard() {
    try {
      setIsBusy(true);
      const data = await loadDashboardData(contractAddress, wallet?.address);
      setAdmin(data.admin);
      setVideos(data.videos);
      setRoleValue(data.roleValue);
      setProfile(data.creatorProfile);
      setStatusMessage(`Loaded PairPlay contract. Found ${data.videoCount} video(s).`);
    } catch (err) {
      setStatusMessage(err.message || "Could not load PairPlay data.");
    } finally {
      setIsBusy(false);
    }
  }

  useEffect(() => {
    if (wallet?.address) refreshDashboard();
  }, [wallet?.address]);

  async function handleConnect() {
    try {
      setIsBusy(true);
      const connected = await connectWallet();
      setWallet(connected);
      setStatusMessage(`Wallet connected: ${connected.address}`);
    } catch (err) {
      setStatusMessage(err.message || "Wallet connection failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function runWrite(action, successMessage) {
    try {
      setIsBusy(true);
      const contract = await getWriteContract(contractAddress);
      const tx       = await action(contract);
      const receipt  = await tx.wait();
      setStatusMessage(`${successMessage} Tx: ${receipt.hash}`);
      await refreshDashboard();
    } catch (err) {
      setStatusMessage(err?.shortMessage || err?.reason || err?.message || "Transaction failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRegisterCreator() {
    await runWrite((c) => c.registerCreator(), "Creator registration successful.");
  }

  async function handleUploadVideo(event) {
    event.preventDefault();
    if (!uploadForm.file && !uploadForm.ipfsHash) {
      setStatusMessage("Please provide a file or an IPFS hash.");
      return;
    }
    try {
      setIsBusy(true);
      let ipfsHash = uploadForm.ipfsHash;
      if (uploadForm.file) {
        setStatusMessage("Uploading file to IPFS…");
        ipfsHash = await uploadToIPFS(uploadForm.file);
        setStatusMessage(`File uploaded to IPFS: ${ipfsHash}`);
      }
      const contract = await getWriteContract(contractAddress);
      const tx       = await contract.uploadVideo(uploadForm.title.trim(), ipfsHash);
      const receipt  = await tx.wait();
      setStatusMessage(`Video "${uploadForm.title}" uploaded! Tx: ${receipt.hash}`);
      setUploadForm(EMPTY_UPLOAD);
      await refreshDashboard();
    } catch (err) {
      setStatusMessage(err.message || "Upload failed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleTipVideo(event) {
    event.preventDefault();
    await runWrite(
      (c) => c.tipCreator(Number(tipForm.videoId), { value: ethers.parseEther(tipForm.amount || "0") }),
      `Tip sent to video #${tipForm.videoId}.`
    );
  }

  async function handleWithdraw() {
    await runWrite((c) => c.withdrawTips(), "Tips withdrawn successfully.");
  }

  async function handleReport(videoId) {
    await runWrite((c) => c.reportVideo(videoId), `Video #${videoId} reported.`);
  }

  async function handleApprove(event) {
    event.preventDefault();
    await runWrite((c) => c.approveContent(Number(reviewForm.videoId)), `Video #${reviewForm.videoId} approved.`);
  }

  async function handleReject() {
    await runWrite((c) => c.rejectContent(Number(reviewForm.videoId)), `Video #${reviewForm.videoId} rejected.`);
  }

  async function handleRemove(videoId) {
    await runWrite((c) => c.removeVideo(videoId), `Video #${videoId} removed.`);
  }

  async function handleAssignRole(event) {
    event.preventDefault();
    await runWrite(
      (c) => c.assignRole(assignForm.address.trim(), Number(assignForm.role)),
      `Role updated for ${assignForm.address}.`
    );
  }

  async function handleLookup(event) {
    event.preventDefault();
    try {
      setIsBusy(true);
      const contract = await getReadContract(contractAddress);
      const result   = await contract.getVideoInfo(Number(lookup.videoId));
      setLookupResult({
        id:          Number(result.id),
        creator:     result.creator,
        title:       result.title,
        ipfsHash:    result.ipfsHash,
        status:      STATUS_LABELS[Number(result.status)] || "Unknown",
        reportCount: Number(result.reportCount),
        tips:        formatEth(result.tipBalance),
      });
      setStatusMessage(`Fetched video #${lookup.videoId}.`);
    } catch (err) {
      setStatusMessage(err.message || "Could not fetch that video.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleLoadReportedVideos() {
    try {
      setIsBusy(true);
      const contract = await getReadContract(contractAddress);
      const ids      = await contract.getReportedVideos();
      setReportedIds(ids.map((id) => Number(id)));
      setStatusMessage(`Loaded ${ids.length} reported video(s).`);
    } catch (err) {
      setStatusMessage(err?.shortMessage || err?.message || "Could not load reported videos.");
    } finally {
      setIsBusy(false);
    }
  }

  const currentRole = ROLE_LABELS[roleValue] || "Viewer";

  /* ─ render ─────────────────────────────────────────── */
  return (
    <div className="app-shell">
      {DEMO_MODE && (
        <div className="demo-banner" role="note">
          {window.self === window.top && (
            <a className="demo-back" href="../../#card-pairplay">← Back to Aya’s portfolio</a>
          )}
          <strong>Demo mode</strong>
          <span>Pretend wallet and sample videos, nothing touches a real blockchain. Tips, uploads and moderation are saved in this browser.</span>
          <button type="button" onClick={() => { resetDemo(); window.location.reload(); }}>Reset demo</button>
        </div>
      )}

      {/* ── Ambient background ── */}
      <div className="bg-orb bg-orb-1" aria-hidden="true" />
      <div className="bg-orb bg-orb-2" aria-hidden="true" />
      <div className="bg-orb bg-orb-3" aria-hidden="true" />
      <div className="bg-grid"         aria-hidden="true" />

      {/* ══ NAVBAR ══════════════════════════════════════════ */}
      <nav className="navbar">
        <div className="navbar-left">
          {/* Brand */}
          <div className="navbar-brand">
            <span className="brand-icon">▶</span>
            <span className="brand-name">PairPlay</span>
          </div>

          {/* Online status */}
          <div className={`online-status status-${onlineStatus.key}`}>
            <span className="status-dot-wrap">
              <span className="status-dot-ring" />
              <span className="status-dot" />
            </span>
            <span className="status-text">{onlineStatus.label}</span>
          </div>
        </div>

        <div className="navbar-right">
          {/* Refresh */}
          <button className="btn-refresh" onClick={refreshDashboard} disabled={isBusy}>
            <RefreshIcon spinning={isBusy} />
            <span>Refresh</span>
          </button>

          {/* Theme toggle */}
          <button
            className="theme-toggle"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>

          {/* Connect */}
          <button
            className={`btn-connect${wallet ? " connected" : ""}`}
            onClick={handleConnect}
            disabled={isBusy}
          >
            {wallet ? shortenAddress(wallet.address) : "Connect Wallet"}
          </button>
        </div>
      </nav>

      {/* ══ HERO ═════════════════════════════════════════════ */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-eyebrow animate-up anim-d1">
            Decentralized Video Platform
          </div>
          <h1 className="hero-title animate-up anim-d2">
            Share. Support.<br />
            <span className="gradient-text">Discover.</span>
          </h1>
          <p className="hero-subtitle animate-up anim-d3">
            Upload videos, tip creators you love, and help moderate content —
            all powered by the PairPlay smart contract on Ethereum.
          </p>
        </div>

        <div className="hero-panel animate-up anim-d3">
          {/* Contract address */}
          <div className="hero-panel-card">
            <span className="panel-label">Contract Address</span>
            <input
              className="contract-input"
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              placeholder="Paste deployed PairPlay address…"
            />
          </div>

          {/* Wallet meta */}
          <div className="meta-quad">
            <div className="meta-quad-item">
              <span className="panel-label">Wallet</span>
              <strong>{shortenAddress(wallet?.address) || "—"}</strong>
            </div>
            <div className="meta-quad-item">
              <span className="panel-label">Role</span>
              <strong>{currentRole}</strong>
            </div>
            <div className="meta-quad-item">
              <span className="panel-label">Admin</span>
              <strong>{shortenAddress(admin) || "—"}</strong>
            </div>
            <div className="meta-quad-item">
              <span className="panel-label">Network</span>
              <strong>
                {wallet ? `${wallet.networkName} (${wallet.chainId})` : "—"}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* ══ STATS ════════════════════════════════════════════ */}
      <section className="stats-section animate-up anim-d4">
        <div className="stats-row">
          <div className="stat-tile">
            <span className="stat-tile-label">Total Videos</span>
            <strong className="stat-tile-value">{stats.totalVideos}</strong>
          </div>
          <div className="stat-tile">
            <span className="stat-tile-label">Approved</span>
            <strong className="stat-tile-value is-approved">{stats.approved}</strong>
          </div>
          <div className="stat-tile">
            <span className="stat-tile-label">Pending</span>
            <strong className="stat-tile-value is-pending">{stats.pending}</strong>
          </div>
          <div className="stat-tile">
            <span className="stat-tile-label">Removed</span>
            <strong className="stat-tile-value is-removed">{stats.removed}</strong>
          </div>
        </div>
      </section>

      {/* ══ MAIN CONTENT ═════════════════════════════════════ */}
      <main className="content-grid">

        {/* ── VIDEO BROWSE ─────────────────────────────────── */}
        <section className="animate-up anim-d5">
          <div className="section-head">
            <div className="section-title-group">
              <span className="eyebrow">Browse contract videos</span>
              <h3>Explore</h3>
            </div>
            <div className="role-tabs">
              {[
                { key: "viewer",    label: "Viewer",    icon: "👁", hint: "Watch + tip" },
                { key: "creator",   label: "Creator",   icon: "𖨆", hint: "Upload" },
                { key: "moderator", label: "Moderator", icon: "🛡", hint: "Review" },
                { key: "admin",     label: "Admin",     icon: "⚙", hint: "Roles" },
              ].map((role) => (
                <button
                  key={role.key}
                  className={`tab-btn role-tab-${role.key}${selectedRole === role.key ? " active" : ""}`}
                  onClick={() => setSelectedRole(role.key)}
                >
                  <span className="tab-icon" aria-hidden="true">{role.icon}</span>
                  <span className="tab-copy">
                    <strong>{role.label}</strong>
                    <small>{role.hint}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="video-grid">
            {videos.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">▶</div>
                <h4>No videos loaded yet</h4>
                <p>
                  Deploy the contract, connect MetaMask, and refresh the dashboard
                  to see on-chain videos appear here.
                </p>
              </div>
            ) : (
              videos.map((video, i) => {
                const isActive  = activeVideo?.id === video.id;
                const inQueue   = videoQueue.some((v) => v.id === video.id);
                const isPreviewing = expandedPreview === video.id;
                return (
                  <article
                    key={video.id}
                    className={`video-card${isActive ? " now-viewing" : ""}${inQueue && !isActive ? " in-queue" : ""}`}
                    style={{ animationDelay: `${0.04 * i}s` }}
                  >
                    {/* IPFS video preview area */}
                    <VideoCardPreview
                      video={video}
                      isExpanded={isPreviewing}
                      onToggle={() =>
                        setExpandedPreview((prev) => prev === video.id ? null : video.id)
                      }
                    />

                    {/* Card content */}
                    <div className="card-body">
                      <div className="video-topline">
                        <span className={`status-badge status-${video.statusLabel.toLowerCase()}`}>
                          {video.statusLabel}
                        </span>
                        <span className="video-id-badge">#{video.id}</span>
                      </div>

                      {isActive && (
                        <div className="now-viewing-banner">Now viewing</div>
                      )}

                      <h4>{video.title}</h4>

                      <div className="video-meta-row">
                        <p>Creator: {shortenAddress(video.creator)}</p>
                        <p className="ipfs-hash-line">
                          <span>IPFS</span>
                          <strong title={video.ipfsHash || "No IPFS hash"}>
                            {formatIpfsHash(video.ipfsHash)}
                          </strong>
                        </p>
                      </div>

                      <dl className="video-metrics">
                        <div>
                          <dt>Reports</dt>
                          <dd>{video.reportCount}</dd>
                        </div>
                        <div>
                          <dt>Tips</dt>
                          <dd>{video.tipBalanceEth} ETH</dd>
                        </div>
                      </dl>

                      <div className="video-actions">
                        {/* Preview toggle */}
                        {video.ipfsHash && (
                          <button
                            className="action-btn preview-toggle"
                            onClick={() =>
                              setExpandedPreview((prev) => prev === video.id ? null : video.id)
                            }
                            title={isPreviewing ? "Hide preview" : "Show preview"}
                          >
                            {isPreviewing ? "▣ Hide" : "▶ Play"}
                          </button>
                        )}

                        <a
                          className="action-btn ipfs-action"
                          href={video.ipfsUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          IPFS ↗
                        </a>

                        {/* Queue button */}
                        <button
                          className="action-btn queue-add"
                          onClick={() => inQueue ? removeFromQueue(video.id) : addToQueue(video)}
                          title={inQueue ? "Remove from queue" : "Add to queue"}
                        >
                          {inQueue ? "− Queue" : "+ Queue"}
                        </button>

                        {/* Play / set active */}
                        <button
                          className="action-btn"
                          onClick={() => setNowPlaying(video)}
                          title="Set as now playing"
                        >
                          {isActive ? "▐▌" : "▶"}
                        </button>

                        {/* Role-gated actions */}
                        {(selectedRole === "viewer" || selectedRole === "creator") &&
                          video.status === 1 && (
                            <button
                              className="action-btn danger"
                              onClick={() => handleReport(video.id)}
                              disabled={isBusy}
                            >
                              Report
                            </button>
                          )}
                        {(selectedRole === "moderator" || selectedRole === "admin") &&
                          video.status !== 3 && (
                            <button
                              className="action-btn danger"
                              onClick={() => handleRemove(video.id)}
                              disabled={isBusy}
                            >
                              Remove
                            </button>
                          )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* ── SIDEBAR ──────────────────────────────────────── */}
        <aside className="side-column">

          {/* ── NOW PLAYING PANEL ── */}
          {activeVideo && (
            <NowPlayingPanel video={activeVideo} />
          )}

          {/* ── QUEUE PANEL ── */}
          <section className="panel queue-panel" style={{ animationDelay: "0.10s" }}>
            <div className="panel-header">
              <span className="eyebrow">Video Queue</span>
              <h3>
                {activeVideo
                  ? `Playing: ${activeVideo.title}`
                  : videoQueue.length
                    ? "Queue ready"
                    : "Queue empty"}
              </h3>
            </div>

            {videoQueue.length > 0 && (
              <>
                <div className="queue-controls">
                  <button className="secondary-button" onClick={playPrev} disabled={videoQueue.length < 2}>
                    ← Prev
                  </button>
                  <button className="primary-button" onClick={playNext} disabled={videoQueue.length < 2}>
                    Next →
                  </button>
                  <button
                    className="secondary-button"
                    onClick={clearQueue}
                    style={{ flex: "0 0 auto", width: "auto", padding: "0.70rem 0.85rem" }}
                    title="Clear queue"
                  >
                    ✕
                  </button>
                </div>

                {/* Progress bar */}
                <div className="queue-progress">
                  <div className="queue-bar-wrap">
                    <div
                      className="queue-bar-fill"
                      style={{ width: `${queueProgress}%` }}
                    />
                  </div>
                  <span>
                    {activeVideo
                      ? `${videoQueue.findIndex((v) => v.id === activeVideo.id) + 1} / ${videoQueue.length}`
                      : `0 / ${videoQueue.length}`}
                  </span>
                </div>
              </>
            )}

            {/* Queue list */}
            <div className="queue-list">
              {videoQueue.length === 0 ? (
                <p className="queue-empty-hint">
                  Add videos from the browse panel using "+ Queue"
                </p>
              ) : (
                videoQueue.map((v, i) => (
                  <div
                    key={v.id}
                    className={`queue-item${activeVideo?.id === v.id ? " queue-active" : ""}`}
                    style={{ animationDelay: `${0.05 * i}s` }}
                  >
                    <span className="queue-pos">
                      {activeVideo?.id === v.id ? "▶" : i + 1}
                    </span>
                    <div className="queue-item-info">
                      <div className="queue-item-title">{v.title}</div>
                      <div className="queue-item-meta">#{v.id} · {v.statusLabel}</div>
                    </div>
                    <div className="queue-item-actions">
                      <button
                        className="queue-icon-btn play-btn"
                        onClick={() => setActiveVideo(v)}
                        title="Set as now playing"
                      >▶</button>
                      <button
                        className="queue-icon-btn remove-btn"
                        onClick={() => removeFromQueue(v.id)}
                        title="Remove from queue"
                      >✕</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* ── CONTRACT ACTIONS PANEL ── */}
          <section className="panel" style={{ animationDelay: "0.15s" }}>
            <div className="panel-header">
              <span className="eyebrow">Contract actions</span>
              <h3 className="role-panel-title">
                <span aria-hidden="true">
                  {selectedRole === "viewer" ? "👁" : selectedRole === "creator" ? "𖨆" : selectedRole === "moderator" ? "🛡" : "⚙"}
                </span>
                {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Panel
              </h3>
            </div>

            {selectedRole === "viewer" && (
              <div className="panel-body">
                <form onSubmit={handleTipVideo} className="form-grid">
                  <label>
                    Video ID
                    <input
                      value={tipForm.videoId}
                      onChange={(e) => setTipForm({ ...tipForm, videoId: e.target.value })}
                    />
                  </label>
                  <label>
                    Tip Amount (ETH)
                    <input
                      value={tipForm.amount}
                      onChange={(e) => setTipForm({ ...tipForm, amount: e.target.value })}
                    />
                  </label>
                  <button className="primary-button tip-creator-button" type="submit" disabled={isBusy}>
                    <span className="button-symbol" aria-hidden="true">💎</span>
                    <span>Tip Creator</span>
                    <span className="button-symbol" aria-hidden="true">💎</span>
                  </button>
                </form>
                <p className="panel-note">
                  Viewers can tip approved videos and report content directly from the video cards.
                </p>
              </div>
            )}

            {selectedRole === "creator" && (
              <div className="panel-body">
                <button className="primary-button" onClick={handleRegisterCreator} disabled={isBusy}>
                  <span className="button-symbol" aria-hidden="true">✦</span>Register as Creator
                </button>
                <form onSubmit={handleUploadVideo} className="form-grid">
                  <label>
                    Video Title
                    <input
                      value={uploadForm.title}
                      onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    />
                  </label>
                  <label>
                    Upload File (optional)
                    <input
                      type="file"
                      accept="video/*,image/*"
                      onChange={(e) =>
                        setUploadForm({ ...uploadForm, file: e.target.files[0], ipfsHash: "" })
                      }
                    />
                  </label>
                  <label>
                    IPFS Hash (paste manually)
                    <input
                      value={uploadForm.ipfsHash}
                      onChange={(e) =>
                        setUploadForm({ ...uploadForm, ipfsHash: e.target.value, file: null })
                      }
                      placeholder="Qm…"
                    />
                  </label>
                  <button className="primary-button" type="submit" disabled={isBusy}>
                    <span className="button-symbol" aria-hidden="true">🢁</span> Upload Video
                  </button>
                </form>
                <button className="secondary-button" onClick={handleWithdraw} disabled={isBusy}>
                  <span className="button-symbol" aria-hidden="true">◎</span> Withdraw Tips
                </button>
                <div className="info-card">
                  <span className="panel-label">Creator Profile</span>
                  <strong>{profile?.isRegistered ? "Registered ✓" : "Not registered"}</strong>
                  <span>Total earned: {profile?.totalEarnedEth || "0.0"} ETH</span>
                </div>
              </div>
            )}

            {selectedRole === "moderator" && (
              <div className="panel-body">
                <form onSubmit={handleApprove} className="form-grid">
                  <label>
                    Video ID
                    <input
                      value={reviewForm.videoId}
                      onChange={(e) => setReviewForm({ videoId: e.target.value })}
                    />
                  </label>
                  <div className="split-row">
                    <button className="primary-button" type="submit" disabled={isBusy}>
                      <span className="button-symbol" aria-hidden="true">✔</span> Approve
                    </button>
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={handleReject}
                      disabled={isBusy}
                    >
                      <span className="button-symbol" aria-hidden="true">✕</span> Reject
                    </button>
                  </div>
                </form>
                <button
                  className="secondary-button"
                  onClick={handleLoadReportedVideos}
                  disabled={isBusy}
                >
                  <span className="button-symbol" aria-hidden="true">⚑</span> Load Reported Videos
                </button>
                <div className="info-card">
                  <span className="panel-label">Reported Video IDs</span>
                  <span className="mono">
                    {reportedIds.length ? reportedIds.join(", ") : "None loaded yet"}
                  </span>
                </div>
              </div>
            )}

            {selectedRole === "admin" && (
              <div className="panel-body">
                <form onSubmit={handleAssignRole} className="form-grid">
                  <label>
                    User Address
                    <input
                      value={assignForm.address}
                      onChange={(e) => setAssignForm({ ...assignForm, address: e.target.value })}
                    />
                  </label>
                  <label>
                    Role
                    <select
                      value={assignForm.role}
                      onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}
                    >
                      {ROLE_OPTIONS.filter((o) => o.value !== 3).map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                  <button className="primary-button" type="submit" disabled={isBusy}>
                    <span className="button-symbol" aria-hidden="true">⚙</span> Assign Role
                  </button>
                </form>
                <p className="panel-note">
                  Admin is set by the contract constructor. This panel assigns Viewer,
                  Creator, or Moderator roles only.
                </p>
              </div>
            )}
          </section>

          {/* ── LOOKUP PANEL ── */}
          <section className="panel" style={{ animationDelay: "0.20s" }}>
            <div className="panel-header">
              <span className="eyebrow">Read functions</span>
              <h3>Look up a video</h3>
            </div>
            <div className="panel-body">
              <form onSubmit={handleLookup} className="form-grid">
                <label>
                  Video ID
                  <input
                    value={lookup.videoId}
                    onChange={(e) => setLookup({ videoId: e.target.value })}
                  />
                </label>
                <button className="secondary-button" type="submit" disabled={isBusy}>
                  Get Video Info
                </button>
              </form>
              {lookupResult && (
                <div className="info-card">
                  <p><strong style={{ color: "var(--text-primary)" }}>Title:</strong> {lookupResult.title}</p>
                  <p className="mono"><strong style={{ color: "var(--text-primary)" }}>Creator:</strong> {lookupResult.creator}</p>
                  <p><strong style={{ color: "var(--text-primary)" }}>Status:</strong> {lookupResult.status}</p>
                  <p><strong style={{ color: "var(--text-primary)" }}>Reports:</strong> {lookupResult.reportCount}</p>
                  <p><strong style={{ color: "var(--text-primary)" }}>Tips:</strong> {lookupResult.tips} ETH</p>
                  <p className="mono"><strong style={{ color: "var(--text-primary)" }}>IPFS:</strong> {lookupResult.ipfsHash}</p>
                </div>
              )}
            </div>
          </section>

          {/* ── ACTIVITY LOG ── */}
          <section className="panel activity-panel" style={{ animationDelay: "0.25s" }}>
            <div className="panel-header">
              <span className="eyebrow">Activity log</span>
              <h3>Latest status</h3>
            </div>
            <p className="status-log">{statusMessage}</p>
          </section>

        </aside>
      </main>

      {/* ══ FOOTER ══════════════════════════════════════════ */}
      <footer className="app-footer">
        <span className="footer-brand">▶ PairPlay</span>
        <span className="footer-addr">
          {contractAddress
            ? `Contract: ${shortenAddress(contractAddress)}`
            : "No contract loaded"}
        </span>
        <div className="footer-links">
          <span>Ethereum</span>
          <span className="footer-dot" />
          <span>IPFS</span>
          <span className="footer-dot" />
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>

    </div>
  );
}

export default App;