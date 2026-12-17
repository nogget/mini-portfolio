import { ethers } from "ethers";
import abi from "../abi/PairPlayABI.json";
import { DEMO_MODE, demoContract, demoMediaUrl } from "./demo";

export const DEFAULT_CONTRACT_ADDRESS = "0x487D85196E5D1C079A20b1c36449EC27a3105530";

export const STATUS_LABELS = { 0: "Pending", 1: "Approved", 2: "Rejected", 3: "Removed" };
export const ROLE_LABELS = { 0: "Viewer", 1: "Creator", 2: "Moderator", 3: "Admin" };
export const ROLE_OPTIONS = [
  { value: 0, label: "Viewer" },
  { value: 1, label: "Creator" },
  { value: 2, label: "Moderator" },
  { value: 3, label: "Admin" },
];

export function formatEth(value) {
  return ethers.formatEther(value || 0);
}

export async function getReadContract(contractAddress) {
  if (DEMO_MODE) return demoContract;
  const provider = new ethers.BrowserProvider(window.ethereum);
  const contract = new ethers.Contract(contractAddress, abi, provider);
  return contract;
}

export async function getWriteContract(contractAddress) {
  if (DEMO_MODE) return demoContract;
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(contractAddress, abi, signer);
  return contract;
}

export async function loadDashboardData(contractAddress, walletAddress) {
  const contract = await getReadContract(contractAddress);

  const admin = await contract.admin();
  const videoCount = Number(await contract.videoCount());

  let roleValue = 0;
  if (walletAddress) {
    const role = await contract.roles(walletAddress);
    roleValue = Number(role);
  }

  let creatorProfile = null;
  if (walletAddress) {
    const profile = await contract.getMyProfile();
    creatorProfile = {
      isRegistered: profile.isRegistered,
      totalEarnedEth: formatEth(profile.totalEarned),
    };
  }

  const videos = [];
  for (let i = 1; i <= videoCount; i++) {
    const video = await contract.getVideoInfo(i);
    const statusNumber = Number(video.status);

    videos.push({
      id: Number(video.id),
      creator: video.creator,
      title: video.title,
      ipfsHash: video.ipfsHash,
      status: statusNumber,
      statusLabel: STATUS_LABELS[statusNumber] || "Unknown",
      reportCount: Number(video.reportCount),
      tipBalanceEth: formatEth(video.tipBalance),
      ipfsUrl: video.ipfsHash ? (DEMO_MODE ? demoMediaUrl(video.ipfsHash) || "#" : `https://ipfs.io/ipfs/${video.ipfsHash}`) : "#",
    });
  }

  return { admin, videoCount, roleValue, creatorProfile, videos };
}