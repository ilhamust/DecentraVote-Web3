// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SimpleVoting {
    struct Candidate {
        string name;
        uint256 voteCount;
    }

    Candidate[] public candidates;
    mapping(address => bool) public hasVoted;

    constructor(string[] memory candidateNames) {
        for (uint i = 0; i < candidateNames.length; i++) {
            candidates.push(
                Candidate(candidateNames[i], 0)
            );
        }
    }

    function vote(uint256 index) external {
        require(!hasVoted[msg.sender], "Already voted");
        require(index < candidates.length, "Invalid index");

        hasVoted[msg.sender] = true;
        candidates[index].voteCount++;
    }

    function getCandidatesCount() external view returns (uint256) {
        return candidates.length;
    }

    function getCandidate(uint256 index)
        external
        view
        returns (string memory, uint256)
    {
        Candidate memory c = candidates[index];
        return (c.name, c.voteCount);
    }
}
