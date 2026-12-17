import { DEMO_MODE, demoUploadToIPFS } from "./demo";

export async function uploadToIPFS(file) {
  if (DEMO_MODE) return demoUploadToIPFS(file);
  const jwt = import.meta.env.VITE_PINATA_JWT;

  if (!jwt) {
    throw new Error("Pinata JWT not found in environment variables");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("name", file.name);
  formData.append("network", "public");

  const response = await fetch("https://uploads.pinata.cloud/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Pinata error:", error);
    throw new Error("Failed to upload to IPFS");
  }

  const data = await response.json();
  return data.data.cid;
}

export function getIPFSUrl(hash) {
  return `https://gateway.pinata.cloud/ipfs/${hash}`;
}
