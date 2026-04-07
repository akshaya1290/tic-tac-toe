const questions = [
    { q: "What does HTML stand for?", options: ["Hyper Text Markup Language", "High Text Making Language", "Hyperlinks and Text Markup Language", "Hyper Tool Markup Language"], a: 0 },
    { q: "Which property is used in CSS to change the background color?", options: ["color", "bgcolor", "background-color", "bg-color"], a: 2 },
    { q: "Which planet is known as the Red Planet?", options: ["Venus", "Jupiter", "Mars", "Saturn"], a: 2 },
    { q: "Who painted the Mona Lisa?", options: ["Vincent van Gogh", "Leonardo da Vinci", "Pablo Picasso", "Claude Monet"], a: 1 },
    { q: "Which is the largest ocean on Earth?", options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"], a: 3 },
    { q: "What is 7 multiplied by 8?", options: ["54", "56", "64", "62"], a: 1 },
    { q: "What is the capital of Japan?", options: ["Seoul", "Beijing", "Tokyo", "Kyoto"], a: 2 },
    { q: "Which gas is most abundant in the Earth's atmosphere?", options: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Hydrogen"], a: 2 },
    { q: "In programming, which symbol is often used for a single-line comment in JS?", options: ["//", "/*", "#", "<!--"], a: 0 },
    { q: "What is the boiling point of water in Celsius?", options: ["90°C", "100°C", "120°C", "0°C"], a: 1 },
    { q: "Who wrote 'Romeo and Juliet'?", options: ["Mark Twain", "Charles Dickens", "William Shakespeare", "Jane Austen"], a: 2 },
    { q: "How many strings does a standard guitar have?", options: ["4", "5", "6", "7"], a: 2 },
    { q: "What is the square root of 144?", options: ["10", "12", "14", "16"], a: 1 },
    { q: "Which mammal can fly?", options: ["Squirrel", "Bat", "Ostrich", "Monkey"], a: 1 },
    { q: "What is the chemical symbol for Gold?", options: ["Ag", "Au", "Gd", "Go"], a: 1 },
    { q: "Which continent is the Sahara Desert located on?", options: ["Asia", "South America", "Africa", "Australia"], a: 2 }
];

let board = Array(9).fill("");
let currentPlayer = "X";
let isGameActive = false;
let scores = { player1: 0, player2: 0, quiz: 0 };
let currentDifficulty = "medium";
let gameMode = "pvai";
let pendingMoveIndex = -1;
let currentQuestionIndex = -1;
let timerInterval = null;

// DOM Elements
const cells = document.querySelectorAll(".cell");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const startModal = document.getElementById("start-modal");
const difficultySelect = document.getElementById("difficulty");
const gameModeSelect = document.getElementById("game-mode");
const difficultyControl = document.getElementById("difficulty-control");
const startBtn = document.getElementById("start-btn");
const labelP1 = document.getElementById("label-p1");
const labelP2 = document.getElementById("label-p2");
const turnIndicator = document.getElementById("turn-indicator");
const scorePlayer = document.getElementById("score-player");
const scoreAI = document.getElementById("score-ai");
const scoreQuiz = document.getElementById("score-quiz");

const quizModal = document.getElementById("quiz-modal");
const questionText = document.getElementById("question-text");
const optionsContainer = document.getElementById("options-container");
const timerText = document.getElementById("timer-text");
const progressCircle = document.querySelector(".progress-ring__circle");

const gameOverModal = document.getElementById("game-over-modal");
const gameOverTitle = document.getElementById("game-over-title");
const gameOverMessage = document.getElementById("game-over-message");
const playAgainBtn = document.getElementById("play-again-btn");

const WIN_CONDITIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

// Audio Context for synthetic sounds
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if(audioCtx.state === "suspended") audioCtx.resume();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === "correct") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.3);
    } else if (type === "wrong") {
        oscillator.type = "sawtooth";
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.4);
    } else if (type === "click") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
    }
}

// Theme Toggle
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    if (document.body.classList.contains("light-mode")) {
        themeIcon.textContent = "🌙";
    } else {
        themeIcon.textContent = "☀️";
    }
    playSound("click");
});

gameModeSelect.addEventListener("change", (e) => {
    if(e.target.value === "pvp") {
        difficultyControl.style.display = "none";
    } else {
        difficultyControl.style.display = "flex";
    }
});

// Start Game
startBtn.addEventListener("click", () => {
    currentDifficulty = difficultySelect.value;
    gameMode = gameModeSelect.value;
    labelP2.textContent = gameMode === "pvp" ? "Player 2 (O)" : "AI (O)";
    startModal.classList.remove("active");
    playSound("click");
    resetBoard();
});

// Play Again
playAgainBtn.addEventListener("click", () => {
    gameOverModal.classList.remove("active");
    playSound("click");
    resetBoard();
});

function resetBoard() {
    board.fill("");
    cells.forEach(cell => {
        cell.className = "cell";
        cell.textContent = "";
    });
    currentPlayer = "X";
    isGameActive = true;
    turnIndicator.textContent = gameMode === "pvp" ? "Player 1's Turn (X)" : "Your Turn!";
}

// Board Interactions
cells.forEach((cell, index) => {
    cell.addEventListener("click", () => handleCellClick(index));
});

function handleCellClick(index) {
    if (board[index] !== "" || !isGameActive) return;
    if (gameMode === "pvai" && currentPlayer !== "X") return;
    playSound("click");
    pendingMoveIndex = index;
    triggerQuiz();
}

// Quiz System
function triggerQuiz() {
    isGameActive = false; // Pause board
    currentQuestionIndex = Math.floor(Math.random() * questions.length);
    const q = questions[currentQuestionIndex];
    
    questionText.textContent = q.q;
    optionsContainer.innerHTML = "";
    
    q.options.forEach((opt, i) => {
        const btn = document.createElement("button");
        btn.className = "glass-btn option-btn";
        btn.textContent = opt;
        btn.addEventListener("click", () => handleAnswer(i, btn));
        optionsContainer.appendChild(btn);
    });

    quizModal.classList.remove("shake");
    quizModal.classList.add("active");
    startTimer(15);
}

function startTimer(seconds) {
    let timeLeft = seconds;
    const maxDash = 163.36;
    timerText.textContent = timeLeft;
    progressCircle.style.strokeDashoffset = 0;
    
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        timerText.textContent = timeLeft;
        const offset = maxDash - (timeLeft / seconds) * maxDash;
        progressCircle.style.strokeDashoffset = offset;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleAnswer(-1, null); // Timeout -> Wrong
        }
    }, 1000);
}

function handleAnswer(selectedIndex, btnElement) {
    clearInterval(timerInterval);
    const q = questions[currentQuestionIndex];
    const isCorrect = selectedIndex === q.a;
    
    const btns = optionsContainer.querySelectorAll("button");
    btns.forEach(b => b.disabled = true);

    if (isCorrect) {
        btnElement.classList.add("correct");
        playSound("correct");
        scores.quiz++;
        scoreQuiz.textContent = scores.quiz;
        
        setTimeout(() => {
            quizModal.classList.remove("active");
            commitPlayerMove();
        }, 1000);
    } else {
        if(btnElement) btnElement.classList.add("wrong");
        btns[q.a].classList.add("correct");
        playSound("wrong");
        quizModal.classList.add("shake");

        setTimeout(() => {
            quizModal.classList.remove("active");
            // Turn skips to next player
            currentPlayer = currentPlayer === "X" ? "O" : "X";
            if (gameMode === "pvai") {
                turnIndicator.textContent = "AI's Turn...";
                setTimeout(playAI, 800);
            } else {
                turnIndicator.textContent = currentPlayer === "X" ? "Player 1's Turn (X)" : "Player 2's Turn (O)";
                isGameActive = true;
            }
        }, 1500);
    }
}

function commitPlayerMove() {
    board[pendingMoveIndex] = currentPlayer;
    updateCellStyles(pendingMoveIndex, currentPlayer);
    
    if (checkWin(currentPlayer)) {
        endGame(currentPlayer);
    } else if (board.every(cell => cell !== "")) {
        endGame("Draw");
    } else {
        currentPlayer = currentPlayer === "X" ? "O" : "X";
        if (gameMode === "pvai") {
            turnIndicator.textContent = "AI's Turn...";
            setTimeout(playAI, 700);
        } else {
            turnIndicator.textContent = currentPlayer === "X" ? "Player 1's Turn (X)" : "Player 2's Turn (O)";
            isGameActive = true;
        }
    }
}

// AI Logic
function playAI() {
    const emptyIndices = board.map((val, i) => val === "" ? i : null).filter(val => val !== null);
    
    if (emptyIndices.length === 0) return;
    
    let moveIndex = -1;

    if (currentDifficulty === "easy") {
        moveIndex = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    } else {
        // Medium: Win, Block, then Random
        moveIndex = findBestMove("O"); 
        if (moveIndex === -1) {
            moveIndex = findBestMove("X"); // block
        }
        if (moveIndex === -1) {
            moveIndex = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        }
    }

    board[moveIndex] = "O";
    playSound("click");
    updateCellStyles(moveIndex, "O");

    if (checkWin("O")) {
        endGame("O");
    } else if (board.every(cell => cell !== "")) {
        endGame("Draw");
    } else {
        currentPlayer = "X";
        isGameActive = true;
        turnIndicator.textContent = "Your Turn!";
    }
}

function findBestMove(playerSymbol) {
    for (let combo of WIN_CONDITIONS) {
        let values = combo.map(i => board[i]);
        if (values.filter(v => v === playerSymbol).length === 2 && values.includes("")) {
            return combo[values.indexOf("")];
        }
    }
    return -1;
}

function updateCellStyles(index, player) {
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add("occupied", player.toLowerCase());
}

function checkWin(player) {
    return WIN_CONDITIONS.some(combo => {
        if (combo.every(index => board[index] === player)) {
            combo.forEach(index => cells[index].classList.add("winner"));
            return true;
        }
        return false;
    });
}

function endGame(winner) {
    isGameActive = false;
    if (winner === "X") {
        scores.player1++;
        scorePlayer.textContent = scores.player1;
        gameOverTitle.textContent = gameMode === "pvp" ? "Player 1 Wins! 🎉" : "You Win! 🎉";
        gameOverTitle.style.background = "linear-gradient(to right, #4ade80, #3b82f6)";
        gameOverTitle.style.webkitBackgroundClip = "text";
        gameOverMessage.textContent = "Great knowledge and strategy!";
        if(window.confetti) {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        }
    } else if (winner === "O") {
        scores.player2++;
        scoreAI.textContent = scores.player2;
        gameOverTitle.textContent = gameMode === "pvp" ? "Player 2 Wins! 🎉" : "AI Wins!";
        gameOverTitle.style.background = "linear-gradient(to right, #f87171, #f97316)";
        gameOverTitle.style.webkitBackgroundClip = "text";
        gameOverMessage.textContent = "Better luck next time.";
        if(gameMode === "pvp" && window.confetti) {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        }
    } else {
        gameOverTitle.textContent = "It's a Draw!";
        gameOverTitle.style.background = "linear-gradient(to right, #94a3b8, #64748b)";
        gameOverTitle.style.webkitBackgroundClip = "text";
        gameOverMessage.textContent = "A tight match.";
    }
    
    setTimeout(() => {
        gameOverModal.classList.add("active");
    }, 1000);
}
