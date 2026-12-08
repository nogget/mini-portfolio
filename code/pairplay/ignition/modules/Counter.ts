import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("PairPlayModule", (m) => {
  const pairPlay = m.contract("PairPlay");

  return { pairPlay };
});