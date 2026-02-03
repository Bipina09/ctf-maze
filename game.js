// Game State
const gameState = {
    isRunning: false,
    score: 0,
    health: 100,
    questionsAnswered: 0,
    currentQuestion: null,
    selectedOption: null
};

// Canvas and Context
let canvas, ctx;

// Player
const player = {
    x: 22,  // Better aligned with maze grid (centered in cell)
    y: 22,  // Better aligned with maze grid (centered in cell)
    width: 15,
    height: 15,
    speed: 3,
    color: '#00ff88'
};

// Maze dimensions
const MAZE_WIDTH = 800;
const MAZE_HEIGHT = 600;
const CELL_SIZE = 20;
const COLS = MAZE_WIDTH / CELL_SIZE;
const ROWS = MAZE_HEIGHT / CELL_SIZE;

// Maze array (0 = path, 1 = wall)
let maze = [];

// Solution path tracking
let solutionPath = [];

// Checkpoints where questions appear
let checkpoints = [];
let completedCheckpoints = new Set();

// Exit
let exit = { x: 750, y: 550, width: 30, height: 30 };

// Input handling - Simple & clean key handling
const keys = {};

document.addEventListener('keydown', (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)) {
        e.preventDefault();
    }
    keys[e.key.toLowerCase()] = true;
});

document.addEventListener('keyup', (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)) {
        e.preventDefault();
    }
    keys[e.key.toLowerCase()] = false;
});

// Cybersecurity Questions Database
const questionsDatabase = [
    {
        question: "What should you do if you receive an email from an unknown sender asking for your password?",
        options: [
            "Reply with your password immediately",
            "Forward the email to all your friends",
            "Delete the email and never share your password",
            "Click all the links in the email"
        ],
        correct: 2,
        points: 20
    },
    {
        question: "Which of these is a strong password?",
        options: [
            "123456",
            "MyDog2023!",
            "password",
            "abcd"
        ],
        correct: 1,
        points: 20
    },
    {
        question: "When you see a lock icon (🔒) in your browser's address bar, what does it mean?",
        options: [
            "The website connection is secure",
            "The website is broken",
            "You need to pay money",
            "The website is slow"
        ],
        correct: 0,
        points: 20
    },
    {
        question: "What should you do before downloading software from the internet?",
        options: [
            "Download from any website you find",
            "Never read reviews or check ratings",
            "Always click 'Yes' to everything",
            "Check if it's from a trusted source"
        ],
        correct: 3,
        points: 20
    },
    {
        question: "If your computer starts running very slowly and shows lots of pop-ups, what might be wrong?",
        options: [
            "It's perfectly normal",
            "It might have malware or viruses",
            "It needs more coffee",
            "Nothing is wrong"
        ],
        correct: 1,
        points: 20
    },
    {
        question: "What's a good habit when using public Wi-Fi?",
        options: [
            "Always do online banking on public Wi-Fi",
            "Share your personal information with everyone",
            "Avoid accessing sensitive information like bank accounts",
            "Keep Wi-Fi password as '123456'"
        ],
        correct: 2,
        points: 20
    },
    {
        question: "How often should you update your passwords?",
        options: [
            "Never, once is enough",
            "Only when you forget them",
            "Every 5 years",
            "Regularly, especially for important accounts"
        ],
        correct: 3,
        points: 20
    },
    {
        question: "You've almost reached the exit! What's the flag format for this CTF?",
        options: [
            "FLAG{format}",
            "CTF{format}",
            "MAZE{format}",
            "WIN{format}"
        ],
        correct: 0,
        points: 20
    }
];

// Initialize game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    generateMaze();
    generateCheckpoints();
    
    gameState.isRunning = true;
    console.log('Game initialized. Running:', gameState.isRunning);
    gameLoop();
}

// Generate maze using recursive backtracking with path tracking
function generateMaze() {
    maze = Array(ROWS).fill(null).map(() => Array(COLS).fill(1));
    solutionPath = [];

    const carve = (x, y) => {
        maze[y][x] = 0;
        solutionPath.push({ x, y });

        const directions = [
            [0, -2], [2, 0], [0, 2], [-2, 0]
        ].sort(() => Math.random() - 0.5);

        for (const [dx, dy] of directions) {
            const nx = x + dx;
            const ny = y + dy;

            if (nx > 0 && nx < COLS - 1 && ny > 0 && ny < ROWS - 1 && maze[ny][nx] === 1) {
                // Carve passage
                maze[y + dy / 2][x + dx / 2] = 0;
                solutionPath.push({ x: x + dx / 2, y: y + dy / 2 });
                carve(nx, ny);
            }
        }
    };

    carve(1, 1);

    // Ensure starting area is clear
    maze[0][1] = 0;
    maze[1][0] = 0;
    maze[2][1] = 0;
    maze[1][2] = 0;

    // Create exit area and add to solution path
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
            maze[ROWS - 2 - i][COLS - 2 - j] = 0;
            solutionPath.push({ x: COLS - 2 - j, y: ROWS - 2 - i });
        }
    }
}

// Generate checkpoint positions ONLY on the solution path
function generateCheckpoints() {
    checkpoints = [];
    completedCheckpoints.clear();

    // Get points from the solution path, skipping start and end
    const pathLength = solutionPath.length;
    const segmentSize = Math.floor(pathLength / 5);
    
    // Place first 4 checkpoints at intervals along the solution path
    for (let i = 1; i <= 4; i++) {
        const pathIndex = i * segmentSize;
        if (pathIndex < pathLength) {
            const pathPoint = solutionPath[pathIndex];
            const x = pathPoint.x * CELL_SIZE + CELL_SIZE / 2 - 15;
            const y = pathPoint.y * CELL_SIZE + CELL_SIZE / 2 - 15;
            
            checkpoints.push({
                x: x,
                y: y,
                width: 30,
                height: 30,
                questionIndex: i - 1,
                active: true
            });
        }
    }
    
    // Place the flag checkpoint (last one) near the exit
    checkpoints.push({
        x: exit.x - 50,
        y: exit.y - 20,
        width: 30,
        height: 30,
        questionIndex: 4,
        active: true
    });
}

// Main game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Update game state
function update() {
    if (!gameState.isRunning) return;

    console.log(keys);

    const oldX = player.x;
    const oldY = player.y;

    // Handle movement - check multiple key combinations
    if (keys['arrowup'] || keys['w'] || keys['up']) {
        player.y -= player.speed;
    }
    if (keys['arrowdown'] || keys['s'] || keys['down']) {
        player.y += player.speed;
    }
    if (keys['arrowleft'] || keys['a'] || keys['left']) {
        player.x -= player.speed;
    }
    if (keys['arrowright'] || keys['d'] || keys['right']) {
        player.x += player.speed;
    }

    // Keep player in bounds
    player.x = Math.max(0, Math.min(MAZE_WIDTH - player.width, player.x));
    player.y = Math.max(0, Math.min(MAZE_HEIGHT - player.height, player.y));

    // Collision detection with walls
    if (isCollidingWithWall(player.x, player.y)) {
        player.x = oldX;
        player.y = oldY;
    }

    // Check checkpoint collision
    checkpointCollision();

    // Check exit collision - only allow exit if flag has been captured
    if (isColliding(player, exit) && completedCheckpoints.has(4)) {
        gameState.isRunning = false;
        showFlagScreen();
    }
}

// Check collision with maze walls
function isCollidingWithWall(x, y) {
    // Check all four corners and center of the player rectangle
    const points = [
        { x: x + 2, y: y + 2 },                                    // Top-left corner (with small margin)
        { x: x + player.width - 2, y: y + 2 },                    // Top-right corner
        { x: x + 2, y: y + player.height - 2 },                   // Bottom-left corner
        { x: x + player.width - 2, y: y + player.height - 2 },    // Bottom-right corner
        { x: x + player.width / 2, y: y + player.height / 2 }     // Center
    ];
    
    for (const point of points) {
        const col = Math.floor(point.x / CELL_SIZE);
        const row = Math.floor(point.y / CELL_SIZE);
        
        if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return true;
        if (maze[row][col] === 1) return true;
    }
    
    return false;
}

// Check collision between two rectangles
function isColliding(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Check checkpoint collision
function checkpointCollision() {
    for (const checkpoint of checkpoints) {
        if (!completedCheckpoints.has(checkpoint.questionIndex) && 
            isColliding(player, checkpoint)) {
            showQuestion(checkpoint.questionIndex);
        }
    }
}

// Draw game
function draw() {
    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, MAZE_WIDTH, MAZE_HEIGHT);

    // Draw maze
    drawMaze();

    // Draw checkpoints
    drawCheckpoints();

    // Draw exit
    drawExit();

    // Draw player
    drawPlayer();
}

// Draw maze walls
function drawMaze() {
    ctx.fillStyle = '#ff006e';
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 0.5;

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (maze[row][col] === 1) {
                const x = col * CELL_SIZE;
                const y = row * CELL_SIZE;
                ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
                ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
            }
        }
    }
}

// Draw checkpoints
function drawCheckpoints() {
    for (const checkpoint of checkpoints) {
        if (completedCheckpoints.has(checkpoint.questionIndex)) {
            ctx.fillStyle = 'rgba(0, 255, 136, 0.3)';
        } else {
            ctx.fillStyle = '#00d4ff';
        }

        ctx.beginPath();
        ctx.arc(checkpoint.x + checkpoint.width / 2, 
                checkpoint.y + checkpoint.height / 2, 
                15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw question mark or flag
        ctx.fillStyle = '#000';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (!completedCheckpoints.has(checkpoint.questionIndex)) {
            // Show flag symbol for the last checkpoint (index 4), question mark for others
            const symbol = checkpoint.questionIndex === 4 ? '🚩' : '?';
            ctx.fillText(symbol, checkpoint.x + checkpoint.width / 2, checkpoint.y + checkpoint.height / 2);
        } else {
            ctx.fillText('✓', checkpoint.x + checkpoint.width / 2, checkpoint.y + checkpoint.height / 2);
        }
    }
}

// Draw exit
function drawExit() {
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(exit.x, exit.y, exit.width, exit.height);

    ctx.fillStyle = '#000';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', exit.x + exit.width / 2, exit.y + exit.height / 2);
}

// Draw player
function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Draw glow
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x - 2, player.y - 2, player.width + 4, player.height + 4);
    
    // Debug info
    ctx.fillStyle = '#fff';
    ctx.font = '12px Arial';
    ctx.fillText(`Pos: (${Math.floor(player.x)}, ${Math.floor(player.y)})`, 10, 15);
    ctx.fillText(`Running: ${gameState.isRunning}`, 10, 30);
}

// Question system
function showQuestion(questionIndex) {
    gameState.isRunning = false;
    gameState.currentQuestion = questionIndex;
    gameState.selectedOption = null;

    // Special case for the flag checkpoint (last one)
    if (questionIndex === 4) {
        showFlagCaptureMessage();
        return;
    }

    const question = questionsDatabase[questionIndex];
    document.getElementById('questionText').textContent = question.question;
    document.getElementById('feedbackMessage').textContent = '';
    document.getElementById('feedbackMessage').className = '';

    // Make sure submit button is visible for regular questions
    const submitButton = document.getElementById('submitBtn');
    if (submitButton) {
        submitButton.style.display = 'block';
    }

    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = '';

    question.options.forEach((option, index) => {
        const optionDiv = document.createElement('div');
        optionDiv.className = 'option';
        optionDiv.textContent = option;
        optionDiv.onclick = () => selectOption(index, optionDiv);
        optionsContainer.appendChild(optionDiv);
    });

    document.getElementById('questionModal').classList.remove('hidden');
}

// Select answer option
function selectOption(index, element) {
    document.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
    gameState.selectedOption = index;
}

// Submit answer
function submitAnswer() {
    if (gameState.selectedOption === null) {
        alert('Please select an option!');
        return;
    }

    const question = questionsDatabase[gameState.currentQuestion];
    const feedback = document.getElementById('feedbackMessage');

    if (gameState.selectedOption === question.correct) {
        feedback.textContent = '✓ Correct! Well done!';
        feedback.className = 'correct';
        gameState.score += question.points;
        gameState.questionsAnswered++;
        completedCheckpoints.add(gameState.currentQuestion);

        document.getElementById('score').textContent = gameState.score;

        setTimeout(() => {
            document.getElementById('questionModal').classList.add('hidden');
            gameState.isRunning = true;
        }, 1500);
    } else {
        feedback.textContent = '✗ Incorrect! Try again.';
        feedback.className = 'incorrect';
        gameState.health -= 10;

        if (gameState.health <= 0) {
            gameState.health = 0;
            setTimeout(() => {
                alert('Game Over! Your health reached 0. Try again!');
                location.reload();
            }, 1000);
        }

        const healthFill = document.getElementById('healthFill');
        healthFill.style.width = gameState.health + '%';

        setTimeout(() => {
            document.getElementById('questionModal').classList.add('hidden');
            gameState.isRunning = true;
        }, 1500);
    }
}

// Screen management
function startGame() {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    init();
}

function showInstructions() {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('instructionsScreen').classList.remove('hidden');
}

function backToMenu() {
    location.reload();
}

function showFlagScreen() {
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('flagScreen').classList.remove('hidden');

    // Use captured flag if available, otherwise generate new one
    const flag = window.capturedFlag || generateFlag();
    document.getElementById('flagInput').dataset.correctFlag = flag;
}

// Generate flag (CTF flag format)
function generateFlag() {
    const flagParts = [
        'FLAG',
        Math.random().toString(36).substring(2, 8).toUpperCase(),
        'CTF',
        gameState.questionsAnswered,
        'MAZE'
    ];
    return flagParts.join('_') + '{' + Math.random().toString(36).substring(2, 12) + '}';
}

// Show flag capture congratulations message
function showFlagCaptureMessage() {
    const flag = generateFlag();
    
    document.getElementById('questionText').textContent = '🚩 Congratulations! You have captured the flag!';
    document.getElementById('feedbackMessage').textContent = `Your Flag: ${flag}`;
    document.getElementById('feedbackMessage').className = 'correct';

    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = `<button onclick="copyFlag('${flag}')" style="background: #00ff88; color: #000; padding: 10px 20px; border: none; border-radius: 5px; font-weight: bold; cursor: pointer;">Copy the Flag</button>`;

    // Store flag for later use
    window.capturedFlag = flag;
    
    // Hide the submit answer button
    const submitButton = document.querySelector('button[onclick="submitAnswer()"]');
    if (submitButton) {
        submitButton.style.display = 'none';
    }
    
    document.getElementById('questionModal').classList.remove('hidden');
}

// Complete flag capture and mark checkpoint as completed
function completeFlagCapture() {
    gameState.score += 20;
    gameState.questionsAnswered++;
    completedCheckpoints.add(4);
    
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('questionModal').classList.add('hidden');
    gameState.isRunning = true;
}

// Copy flag to clipboard and complete flag capture
function copyFlag(flag) {
    navigator.clipboard.writeText(flag).then(() => {
        // Update button text to show success
        const button = document.querySelector('button[onclick*="copyFlag"]');
        if (button) {
            button.textContent = 'Flag Copied! ✓';
            button.style.background = '#00ff00';
        }
        
        // Complete the flag capture after a short delay
        setTimeout(() => {
            completeFlagCapture();
        }, 1500);
    }).catch(err => {
        console.error('Failed to copy flag: ', err);
        // Fallback - just complete the capture
        completeFlagCapture();
    });
}

// Check submitted flag
function checkFlag() {
    const input = document.getElementById('flagInput').value.trim();
    const correct = document.getElementById('flagInput').dataset.correctFlag;
    const feedback = document.getElementById('flagFeedback');

    if (input === correct) {
        feedback.textContent = '✓ Correct Flag! You Saved the College!';
        feedback.className = 'correct';

        document.getElementById('finalScore').textContent = gameState.score;
        document.getElementById('questionsAnswered').textContent = gameState.questionsAnswered;

        setTimeout(() => {
            document.getElementById('flagScreen').classList.add('hidden');
            document.getElementById('winScreen').classList.remove('hidden');
        }, 2000);
    } else {
        feedback.textContent = '✗ Incorrect flag. Try again!';
        feedback.className = 'incorrect';
    }
}
