import { ethers } from "hardhat";

async function main() {
  console.log("Deploying PairPlay contract...");

  const PairPlay = await ethers.getContractFactory("PairPlay");
  const pairplay = await PairPlay.deploy();

  await pairplay.waitForDeployment();

  const address = await pairplay.getAddress();
  console.log("PairPlay deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});