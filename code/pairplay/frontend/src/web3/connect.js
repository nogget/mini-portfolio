import { ethers } from "ethers";
import { DEMO_MODE, demoConnectWallet } from "./demo";

export async function getBrowserProvider() {
  const provider = new ethers.BrowserProvider(window.ethereum);
  return provider;
}

export async function connectWallet() {
  if (DEMO_MODE) return demoConnectWallet();
  if (!window.ethereum) {
    alert("Please install MetaMask.");
    return null;
  }

  const provider = await getBrowserProvider();
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();

  return { address, chainId: Number(network.chainId), networkName: network.name };
}

// address short for the UI
export function shortenAddress(address) {
  if (!address) return "Not connected";
  return address.slice(0, 6) + "..." + address.slice(-4);
}