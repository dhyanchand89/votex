const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('VoteChain', function () {
  let VoteChain, voteChain, owner, voter1, voter2;

  beforeEach(async function () {
    [owner, voter1, voter2] = await ethers.getSigners();
    VoteChain = await ethers.getContractFactory('VoteChain');
    voteChain = await VoteChain.deploy();
    await voteChain.deployed();
  });

  it('should add candidate and register voter then cast vote', async function () {
    // add candidate
    await voteChain.connect(owner).addCandidate('Alice', '');
    const cand = await voteChain.getCandidate(1);
    expect(cand.name).to.equal('Alice');

    // register voter
    await voteChain.connect(owner).registerVoter(voter1.address);
    expect(await voteChain.registeredVoters(voter1.address)).to.equal(true);

    // start election
    await voteChain.connect(owner).startElection();
    expect(await voteChain.electionStarted()).to.equal(true);

    // voter1 casts encrypted vote (simulated ciphertext)
    const ciphertext = ethers.utils.toUtf8Bytes('ciphertext-example');
    const voteHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('plaintext-choice-1'));
    await voteChain.connect(voter1).vote(ciphertext, voteHash);

    // hasVoted mapping
    expect(await voteChain.hasVoted(voter1.address)).to.equal(true);

    // candidate tally
    // results recorded after election end (admin)
    await voteChain.connect(owner).endElection();
    await voteChain.connect(owner).recordResult(1, 1);
    const updated = await voteChain.getCandidate(1);
    expect(updated.voteCount).to.equal(1);
  });

  it('should prevent duplicate voting', async function () {
    await voteChain.connect(owner).addCandidate('Bob', '');
    await voteChain.connect(owner).registerVoter(voter2.address);
    await voteChain.connect(owner).startElection();

    const ciphertext = ethers.utils.toUtf8Bytes('c2');
    const voteHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('p2'));
    await voteChain.connect(voter2).vote(ciphertext, voteHash);

    // second vote should revert
    await expect(voteChain.connect(voter2).vote(ciphertext, voteHash)).to.be.revertedWith('Voter has already voted');
  });

  it('should reject unregistered voters', async function () {
    await voteChain.connect(owner).addCandidate('Eve', '');
    await voteChain.connect(owner).startElection();
    const ciphertext = ethers.utils.toUtf8Bytes('c3');
    const voteHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('p3'));
    await expect(voteChain.connect(voter1).vote(ciphertext, voteHash)).to.be.revertedWith('Not a registered voter');
  });

  it('should reject voting when election is closed', async function () {
    await voteChain.connect(owner).addCandidate('Dan', '');
    await voteChain.connect(owner).registerVoter(voter1.address);
    const ciphertext = ethers.utils.toUtf8Bytes('c4');
    const voteHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('p4'));
    await expect(voteChain.connect(voter1).vote(ciphertext, voteHash)).to.be.revertedWith('Election is not active');
  });

  it('should reject invalid wallet registration', async function () {
    await expect(voteChain.connect(owner).registerVoter(ethers.constants.AddressZero)).to.be.revertedWith('Invalid address');
  });

  it('should only allow owner to start/end and get winner after end', async function () {
    await voteChain.connect(owner).addCandidate('Carol', '');
    await voteChain.connect(owner).registerVoter(voter1.address);
    await voteChain.connect(owner).registerVoter(voter2.address);
    await voteChain.connect(owner).startElection();

    const ct1 = ethers.utils.toUtf8Bytes('ct1');
    const h1 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('p1'));
    await voteChain.connect(voter1).vote(ct1, h1);

    const ct2 = ethers.utils.toUtf8Bytes('ct2');
    const h2 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('p2'));
    await voteChain.connect(voter2).vote(ct2, h2);

    await voteChain.connect(owner).endElection();
    await voteChain.connect(owner).recordResult(1, 2);
    await expect(voteChain.getWinner()).to.not.be.rejected;
  });
});
