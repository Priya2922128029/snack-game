const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const restartBtn = document.getElementById('restart-btn');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const pausedScreen = document.getElementById('paused-screen');

// Game settings
const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE; // 20x20 grid
let GAME_SPEED = 10; // Moves per second (initial)
let lastRenderTime = 0;
let gameOver = false;
let gamePaused = false;
let gameStarted = false;

// Snake state
const SNAKE_BODY_color = '#34d399';
const SNAKE_HEAD_color = '#10b981';
let snakeBody = [
    { x: 10, y: 10 }
];
let inputDirection = { x: 0, y: 0 };
let lastInputDirection = { x: 0, y: 0 };
let newSegments = 0;

// Food state
let food = getRandomFoodPosition();
const EXPANSION_RATE = 1;
let score = 0;
let highScore = localStorage.getItem('snake-high-score') || 0;
highScoreElement.textContent = highScore;

// Game Loop
function main(currentTime) {
    if (gameOver) {
        if (confirmHighScore()) {
            highScoreElement.textContent = highScore;
        }
        gameOverScreen.classList.remove('hidden');
        return;
    }

    window.requestAnimationFrame(main);

    if (!gameStarted || gamePaused) return;

    const secondsSinceLastRender = (currentTime - lastRenderTime) / 1000;
    if (secondsSinceLastRender < 1 / GAME_SPEED) return;

    lastRenderTime = currentTime;

    update();
    draw();
}

function startGame() {
    if (gameStarted) return;
    gameStarted = true;
    startScreen.classList.add('hidden');
    inputDirection = { x: 0, y: -1 }; // Start moving up
    lastInputDirection = { x: 0, y: -1 };
    window.requestAnimationFrame(main);
}

function update() {
    updateSnake();
    updateFood();
    checkForDeath();
}

function draw() {
    // Clear canvas
    ctx.fillStyle = '#1e293b'; // Matches CSS var --board-bg
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawFood();
    drawSnake();
}

// Snake Logic
function updateSnake() {
    addSegments();

    const input = getInputDirection();
    const head = { x: snakeBody[0].x + input.x, y: snakeBody[0].y + input.y };

    snakeBody.unshift(head); // Add new head
    snakeBody.pop(); // Remove tail
}

function drawSnake() {
    snakeBody.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? SNAKE_HEAD_color : SNAKE_BODY_color;

        // Add a slight glow/shadow for style
        ctx.shadowColor = index === 0 ? 'rgba(16, 185, 129, 0.5)' : 'transparent';
        ctx.shadowBlur = index === 0 ? 10 : 0;

        ctx.fillRect(
            segment.x * GRID_SIZE,
            segment.y * GRID_SIZE,
            GRID_SIZE - 2, // -2 for a small gap creating grid effect
            GRID_SIZE - 2
        );

        ctx.shadowBlur = 0; // Reset
    });
}

function expandSnake(amount) {
    newSegments += amount;
}

function onSnake(position, { ignoreHead = false } = {}) {
    return snakeBody.some((segment, index) => {
        if (ignoreHead && index === 0) return false;
        return equalPositions(segment, position);
    });
}

function equalPositions(pos1, pos2) {
    return pos1.x === pos2.x && pos1.y === pos2.y;
}

function addSegments() {
    for (let i = 0; i < newSegments; i++) {
        snakeBody.push({ ...snakeBody[snakeBody.length - 1] });
    }
    newSegments = 0;
}

// Food Logic
function updateFood() {
    if (onSnake(food)) {
        expandSnake(EXPANSION_RATE);
        food = getRandomFoodPosition();
        incrementScore();
        increaseSpeed();
    }
}

function drawFood() {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    // Draw as a circle for variety
    const centerX = food.x * GRID_SIZE + GRID_SIZE / 2;
    const centerY = food.y * GRID_SIZE + GRID_SIZE / 2;
    const radius = GRID_SIZE / 2 - 2;

    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Add a pulse effect occasionally could be done here, but simple fill is fine for now
}

function getRandomFoodPosition() {
    let newFoodPosition;
    while (newFoodPosition == null || onSnake(newFoodPosition)) {
        newFoodPosition = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
    }
    return newFoodPosition;
}

function checkForDeath() {
    const head = snakeBody[0];

    // Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver = true;
    }

    // Self Collision
    if (onSnake(head, { ignoreHead: true })) {
        gameOver = true;
    }
}

// Input Logic
window.addEventListener('keydown', e => {
    if (!gameStarted && (e.key.startsWith('Arrow') || e.code === 'Space')) {
        startGame();
        return;
    }

    switch (e.key) {
        case 'ArrowUp':
            if (lastInputDirection.y !== 0) break;
            inputDirection = { x: 0, y: -1 };
            break;
        case 'ArrowDown':
            if (lastInputDirection.y !== 0) break;
            inputDirection = { x: 0, y: 1 };
            break;
        case 'ArrowLeft':
            if (lastInputDirection.x !== 0) break;
            inputDirection = { x: -1, y: 0 };
            break;
        case 'ArrowRight':
            if (lastInputDirection.x !== 0) break;
            inputDirection = { x: 1, y: 0 };
            break;
        case 'Escape':
            togglePause();
            break;
    }
});

function getInputDirection() {
    lastInputDirection = inputDirection;
    return inputDirection;
}

// Score Logic
function incrementScore() {
    score++;
    scoreElement.textContent = score;
    scoreElement.parentElement.classList.add('pulse');
    setTimeout(() => {
        scoreElement.parentElement.classList.remove('pulse');
    }, 200);
}

function increaseSpeed() {
    // Cap speed at 25
    if (GAME_SPEED < 25) {
        GAME_SPEED += 0.5;
    }
}

function confirmHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snake-high-score', highScore);
        return true;
    }
    return false;
}

function togglePause() {
    if (!gameStarted || gameOver) return;

    gamePaused = !gamePaused;
    if (gamePaused) {
        pausedScreen.classList.remove('hidden');
    } else {
        pausedScreen.classList.add('hidden');
        window.requestAnimationFrame(main);
    }
}

// Restart
restartBtn.addEventListener('click', () => {
    window.location.reload();
    // Alternatively, reset state variables instead of reload:
    // score = 0;
    // scoreElement.textContent = 0;
    // snakeBody = [{ x: 10, y: 10 }];
    // food = getRandomFoodPosition();
    // inputDirection = { x: 0, y: 0 };
    // gameOver = false;
    // gameStarted = false;
    // GAME_SPEED = 10;
    // gameOverScreen.classList.add('hidden');
    // startScreen.classList.remove('hidden');
});

// Initial draw to show something on screen
draw();
