import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const PairPlayModule = buildModule("PairPlayModule", (m) => {
  const pairplay = m.contract("PairPlay");
  return { pairplay };
});

export default PairPlayModule;