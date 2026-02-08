import { ethers } from "https://cdnjs.cloudflare.com/ajax/libs/ethers/6.11.1/ethers.min.js";

// --- 配置区：请替换为你自己的信息 ---
const contractAddress = "0xCC936F48753EC29a882faAca17F0cDB9f4D47fA8"; 
const abi = [
    {"inputs":[],"stateMutability":"nonpayable","type":"constructor"},
    {"inputs":[],"name":"getBalance","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
    {"inputs":[],"name":"owner","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},
    {"inputs":[],"name":"tip","outputs":[],"stateMutability":"payable","type":"function"},
    {"inputs":[],"name":"withdraw","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"stateMutability":"payable","type":"receive"}
];

let provider;
let signer;
let contract;

const connectBtn = document.getElementById("connectBtn");
const tipBtn = document.getElementById("tipBtn");
const statusDiv = document.getElementById("status");
const balanceDisplay = document.getElementById("balanceDisplay");
const actionArea = document.getElementById("actionArea");

// 更新余额的函数
async function refreshBalance() {
    try {
        // 直接从合约地址查询实时余额（最准，不需要调用 getBalance 函数）
        const balanceWei = await provider.getBalance(contractAddress);
        const balanceEth = ethers.formatEther(balanceWei);
        balanceDisplay.innerText = `余额: ${parseFloat(balanceEth).toFixed(4)} ETH`;
    } catch (err) {
        console.error("更新余额失败", err);
    }
}

// 连接钱包
async function connect() {
    if (!window.ethereum) {
        statusDiv.innerText = "错误：未检测到 MetaMask！";
        return;
    }

    try {
        statusDiv.innerText = "正在连接...";
        provider = new ethers.BrowserProvider(window.ethereum);
        
        // 强制检查网络（Sepolia 链 ID 是 11155111）
        const network = await provider.getNetwork();
        if (network.chainId !== 11155111n) {
            statusDiv.innerText = "请切换 MetaMask 到 Sepolia 测试网！";
            return;
        }

        signer = await provider.getSigner();
        contract = new ethers.Contract(contractAddress, abi, signer);

        const userAddr = await signer.getAddress();
        statusDiv.innerText = `已连接: ${userAddr.substring(0,6)}...${userAddr.substring(38)}`;
        connectBtn.style.display = "none";
        actionArea.style.display = "block";

        // 连接成功后立即刷新余额
        await refreshBalance();
    } catch (err) {
        statusDiv.innerText = "连接失败: " + err.message;
    }
}

// 发送打赏
async function sendTip() {
    const amount = document.getElementById("tipAmount").value;
    if (!amount || amount <= 0) {
        statusDiv.innerText = "请输入有效的金额";
        return;
    }

    try {
        statusDiv.innerText = "等待钱包确认交易...";
        const tx = await contract.tip({
            value: ethers.parseEther(amount)
        });

        statusDiv.innerText = "交易已发出，等待区块确认...";
        await tx.wait(); // 等待上链

        statusDiv.innerText = "打赏成功！感谢支持！";
        document.getElementById("tipAmount").value = "";
        
        // 交易成功后自动更新余额
        await refreshBalance();
    } catch (err) {
        statusDiv.innerText = "交易取消或失败";
        console.error(err);
    }
}

// 绑定事件
connectBtn.addEventListener("click", connect);
tipBtn.addEventListener("click", sendTip);

// 监听账户切换或网络切换
if (window.ethereum) {
    window.ethereum.on('accountsChanged', () => window.location.reload());
    window.ethereum.on('chainChanged', () => window.location.reload());
}