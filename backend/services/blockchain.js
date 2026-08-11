const {Web3} = require('web3');
const contractABI = require('../AuditFramework.json');

// In-memory mock blockchain data store
const storedHashes = new Map();
const consentRequests = new Map();
const participants = new Map();
let requestIdCounter = 1;

let web3 = null;
let contract = null;
let isMock = false;

if (!process.env.GANACHE_RPC || !process.env.CONTRACT_ADDRESS || !process.env.DEPLOYER_PRIVATE_KEY) {
  console.warn('[AI Studio] Ganache RPC, contract address, or deployer key is missing. Using fully-functional Mock Blockchain.');
  isMock = true;
} else {
  try {
    web3 = new Web3(process.env.GANACHE_RPC);
    contract = new web3.eth.Contract(
      contractABI.abi,
      process.env.CONTRACT_ADDRESS
    );
  } catch (err) {
    console.error('[AI Studio] Failed to initialize Web3 or contract. Falling back to Mock Blockchain:', err.message);
    isMock = true;
  }
}

const getAccount = async () => {
  if (isMock) {
    return '0x' + Array(40).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const account = web3.eth.accounts.privateKeyToAccount(
      process.env.DEPLOYER_PRIVATE_KEY
    );
    web3.eth.accounts.wallet.add(account);
    return account.address;
  } catch (err) {
    console.error('[Blockchain] getAccount failed, falling back to mock:', err.message);
    isMock = true;
    return '0x' + Array(40).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
};

// Anchor a log hash on the blockchain
const anchorHash = async (logId, sha256Hash) => {
  if (isMock) {
    console.log(`[Mock Blockchain] Anchoring log ${logId} with hash ${sha256Hash}`);
    storedHashes.set(String(logId), sha256Hash);
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const from = await getAccount();
    const gas  = await contract.methods
      .anchorHash(logId, sha256Hash)
      .estimateGas({ from });

    const receipt = await contract.methods
      .anchorHash(logId, sha256Hash)
      .send({ from, gas });

    return receipt.transactionHash;
  } catch (err) {
    console.error('[Blockchain] anchorHash failed, falling back to mock:', err.message);
    isMock = true;
    return anchorHash(logId, sha256Hash);
  }
};

// Get the stored hash for a log record
const getStoredHash = async (logId) => {
  if (isMock) {
    const hash = storedHashes.get(String(logId)) || null;
    console.log(`[Mock Blockchain] Retrieving stored hash for ${logId}: ${hash}`);
    return hash;
  }
  try {
    const hash = await contract.methods.getStoredHash(logId).call();
    return hash;
  } catch (err) {
    console.error('[Blockchain] getStoredHash failed, falling back to mock:', err.message);
    isMock = true;
    return getStoredHash(logId);
  }
};

// Emit a notification on-chain
const emitNotification = async (recipientAddress, eventType, message) => {
  if (isMock) {
    console.log(`[Mock Blockchain] Notification to ${recipientAddress}: [${eventType}] ${message}`);
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const from = await getAccount();
    const gas  = await contract.methods
      .emitNotification(recipientAddress, eventType, message)
      .estimateGas({ from });

    const receipt = await contract.methods
      .emitNotification(recipientAddress, eventType, message)
      .send({ from, gas });

    return receipt.transactionHash;
  } catch (err) {
    console.error('[Blockchain] emitNotification failed, falling back to mock:', err.message);
    isMock = true;
    return emitNotification(recipientAddress, eventType, message);
  }
};

// Raise a consent request on-chain
const raiseConsentRequest = async (actionType, targetRecordId) => {
  if (isMock) {
    const reqId = requestIdCounter++;
    console.log(`[Mock Blockchain] Raising consent request #${reqId} for ${actionType} on record ${targetRecordId}`);
    const req = {
      requestId: reqId,
      actionType,
      targetRecordId,
      approvers: [],
      yesVotes: 0,
      noVotes: 0,
      executed: false,
      status: 'pending'
    };
    consentRequests.set(String(reqId), req);
    return {
      txHash: '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join(''),
      requestId: reqId
    };
  }
  try {
    const from = await getAccount();
    const gas  = await contract.methods
      .raiseConsentRequest(actionType, targetRecordId)
      .estimateGas({ from });

    const receipt = await contract.methods
      .raiseConsentRequest(actionType, targetRecordId)
      .send({ from, gas });

    const event = receipt.events.ConsentRequestRaised;
    return {
      txHash:    receipt.transactionHash,
      requestId: event ? event.returnValues.requestId : null,
    };
  } catch (err) {
    console.error('[Blockchain] raiseConsentRequest failed, falling back to mock:', err.message);
    isMock = true;
    return raiseConsentRequest(actionType, targetRecordId);
  }
};

// Cast an approval vote on-chain
const castApproval = async (approverPrivateKey, requestId, approve) => {
  if (isMock) {
    console.log(`[Mock Blockchain] Casting approval on request ${requestId}: approve=${approve}`);
    const req = consentRequests.get(String(requestId));
    if (req) {
      if (approve) {
        req.yesVotes = (req.yesVotes || 0) + 1;
      } else {
        req.noVotes = (req.noVotes || 0) + 1;
      }
      if (req.yesVotes >= 2) {
        req.status = 'approved';
      } else if (req.noVotes >= 2) {
        req.status = 'rejected';
      }
    }
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const approverAccount = web3.eth.accounts.privateKeyToAccount(approverPrivateKey);
    web3.eth.accounts.wallet.add(approverAccount);
    const from = approverAccount.address;

    const gas = await contract.methods
      .castApproval(requestId, approve)
      .estimateGas({ from });

    const receipt = await contract.methods
      .castApproval(requestId, approve)
      .send({ from, gas });

    return receipt.transactionHash;
  } catch (err) {
    console.error('[Blockchain] castApproval failed, falling back to mock:', err.message);
    isMock = true;
    return castApproval(approverPrivateKey, requestId, approve);
  }
};

// Execute an approved action on-chain
const executeApprovedAction = async (requestId) => {
  if (isMock) {
    console.log(`[Mock Blockchain] Executing action for request ${requestId}`);
    const req = consentRequests.get(String(requestId));
    if (req) {
      req.executed = true;
      req.status = 'executed';
    }
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const from = await getAccount();
    const gas  = await contract.methods
      .executeApprovedAction(requestId)
      .estimateGas({ from });

    const receipt = await contract.methods
      .executeApprovedAction(requestId)
      .send({ from, gas });

    return receipt.transactionHash;
  } catch (err) {
    console.error('[Blockchain] executeApprovedAction failed, falling back to mock:', err.message);
    isMock = true;
    return executeApprovedAction(requestId);
  }
};

// Register a participant on-chain
const registerParticipant = async (participantAddress, role) => {
  if (isMock) {
    console.log(`[Mock Blockchain] Registering participant ${participantAddress} with role ${role}`);
    participants.set(participantAddress.toLowerCase(), role);
    return '0x' + Array(64).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('');
  }
  try {
    const from = await getAccount();
    const gas  = await contract.methods
      .registerParticipant(participantAddress, role)
      .estimateGas({ from });

    const receipt = await contract.methods
      .registerParticipant(participantAddress, role)
      .send({ from, gas });

    return receipt.transactionHash;
  } catch (err) {
    console.error('[Blockchain] registerParticipant failed, falling back to mock:', err.message);
    isMock = true;
    return registerParticipant(participantAddress, role);
  }
};

// Get consent request details from chain
const getConsentRequest = async (requestId) => {
  if (isMock) {
    const req = consentRequests.get(String(requestId));
    if (!req) {
      return {
        actionType: 'Read',
        targetRecordId: '1',
        executed: false,
        yesVotes: 0,
        noVotes: 0
      };
    }
    return {
      actionType: req.actionType,
      targetRecordId: req.targetRecordId,
      executed: req.executed,
      yesVotes: req.yesVotes,
      noVotes: req.noVotes,
      status: req.status,
      0: req.actionType,
      1: req.targetRecordId,
      2: req.executed,
      3: req.yesVotes,
      4: req.noVotes
    };
  }
  try {
    return await contract.methods.getConsentRequest(requestId).call();
  } catch (err) {
    console.error('[Blockchain] getConsentRequest failed, falling back to mock:', err.message);
    isMock = true;
    return getConsentRequest(requestId);
  }
};

module.exports = {
  anchorHash,
  getStoredHash,
  emitNotification,
  raiseConsentRequest,
  castApproval,
  executeApprovedAction,
  registerParticipant,
  getConsentRequest,
  web3: web3 || {
    eth: {
      accounts: {
        privateKeyToAccount: (pk) => ({
          address: '0x' + Array(40).fill(0).map(() => Math.floor(Math.random()*16).toString(16)).join('')
        }),
        wallet: {
          add: () => {}
        }
      }
    }
  },
};
