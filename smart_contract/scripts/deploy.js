async function main() {
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);

  const VoteChain = await ethers.getContractFactory('VoteChain');
  const vote = await VoteChain.deploy();
  await vote.deployed();
  console.log('VoteChain deployed to:', vote.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
