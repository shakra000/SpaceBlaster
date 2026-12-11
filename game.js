document.addEventListener('DOMContentLoaded', () => {
    // Game elements
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const startScreen = document.getElementById('start-screen');
    const gameOverScreen = document.getElementById('game-over');
    const startButton = document.getElementById('start-button');
    const restartButton = document.getElementById('restart-button');
    const scoreDisplay = document.getElementById('score');
    const finalScoreDisplay = document.getElementById('final-score');
    
    // Sound effects, generated with the Web Audio API so the game needs no audio files
    let audioCtx = null;
    function getAudio() {
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }
    function playSound(kind) {
        const ac = getAudio();
        if (!ac) return;
        const now = ac.currentTime;
        const gain = ac.createGain();
        gain.connect(ac.destination);
        if (kind === 'shoot') {
            const osc = ac.createOscillator();
            osc.type = 'square';
            osc.frequency.setValueAtTime(1100, now);
            osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.connect(gain);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (kind === 'explosion') {
            const len = Math.floor(ac.sampleRate * 0.5);
            const buffer = ac.createBuffer(1, len, ac.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
            }
            const src = ac.createBufferSource();
            src.buffer = buffer;
            gain.gain.setValueAtTime(0.22, now);
            src.connect(gain);
            src.start(now);
        } else if (kind === 'gameover') {
            [440, 330, 220].forEach((f, i) => {
                const osc = ac.createOscillator();
                osc.type = 'square';
                osc.frequency.setValueAtTime(f, now + i * 0.18);
                gain.gain.setValueAtTime(0.09, now + i * 0.18);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.17);
                osc.connect(gain);
                osc.start(now + i * 0.18);
                osc.stop(now + i * 0.18 + 0.18);
            });
        }
    }
    
    // Set canvas size based on container
    function resizeCanvas() {
        const container = document.getElementById('game-container');
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
    }
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Game settings
    let GAME_WIDTH = canvas.width;
    let GAME_HEIGHT = canvas.height;
    
    // Game state
    let gameRunning = false;
    let score = 0;
    let highScore = localStorage.getItem('highScore') || 0;
    
    // Player
    const player = {
        x: GAME_WIDTH / 2 - 25,
        y: GAME_HEIGHT - 80,
        width: 30,
        height: 30,
        speed: 6,
        color: '#00ffcc',
        isMovingLeft: false,
        isMovingRight: false
    };
    
    // Bullets
    let bullets = [];
    const bulletSpeed = 8;
    const bulletSize = 4;
    
    // Enemies
    let enemies = [];
    const enemySize = 30;
    let enemySpeed = 1.5;
    let enemySpawnRate = 60; // frames
    
    // Stars background
    let stars = [];
    for (let i = 0; i < 50; i++) {
        stars.push({
            x: Math.random() * GAME_WIDTH,
            y: Math.random() * GAME_HEIGHT,
            size: Math.random() * 2 + 1,
            speed: Math.random() * 3 + 1
        });
    }
    
    // Start game
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', startGame);
    
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (!gameRunning) return;
        
        if (e.key === 'ArrowLeft') {
            player.isMovingLeft = true;
        } else if (e.key === 'ArrowRight') {
            player.isMovingRight = true;
        } else if (e.key === ' ') {
            shoot();
        }
    });
    
    document.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft') {
            player.isMovingLeft = false;
        } else if (e.key === 'ArrowRight') {
            player.isMovingRight = false;
        }
    });
    
    function startGame() {
        gameRunning = true;
        score = 0;
        scoreDisplay.textContent = score;
        player.x = GAME_WIDTH / 2 - player.width / 2;
        bullets = [];
        enemies = [];
        enemySpeed = 1.5;
        enemySpawnRate = 60;
        
        startScreen.style.display = 'none';
        gameOverScreen.style.display = 'none';
        
        // Start game loop
        requestAnimationFrame(gameLoop);
    }
    
    function gameLoop() {
        if (!gameRunning) return;
        
        // Update dimensions in case of resize
        GAME_WIDTH = canvas.width;
        GAME_HEIGHT = canvas.height;
        
        // Clear canvas
        ctx.fillStyle = '#0a0a20';
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        
        // Draw stars
        drawStars();
        
        // Update and draw player
        updatePlayer();
        drawPlayer();
        
        // Update and draw bullets
        updateBullets();
        drawBullets();
        
        // Spawn and update enemies
        if (Math.random() * enemySpawnRate < 1) {
            spawnEnemy();
        }
        updateEnemies();
        drawEnemies();
        
        // Check collisions
        checkCollisions();
        
        // Continue game loop
        requestAnimationFrame(gameLoop);
    }
    
    function drawStars() {
        ctx.fillStyle = '#ffffff';
        stars.forEach(star => {
            ctx.fillRect(star.x, star.y, star.size, star.size);
            star.y += star.speed;
            if (star.y > GAME_HEIGHT) {
                star.y = 0;
                star.x = Math.random() * GAME_WIDTH;
            }
        });
    }
    
    function updatePlayer() {
        if (player.isMovingLeft && player.x > 0) {
            player.x -= player.speed;
        }
        if (player.isMovingRight && player.x < GAME_WIDTH - player.width) {
            player.x += player.speed;
        }
    }
    
    function drawPlayer() {
        // Draw player ship with neon glow
        ctx.fillStyle = player.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = player.color;
        
        // Ship body
        ctx.beginPath();
        ctx.moveTo(player.x + player.width / 2, player.y);
        ctx.lineTo(player.x + player.width, player.y + player.height);
        ctx.lineTo(player.x, player.y + player.height);
        ctx.closePath();
        ctx.fill();
        
        // Cockpit
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(player.x + player.width / 2, player.y + player.height / 2, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
    }
    
    function shoot() {
        bullets.push({
            x: player.x + player.width / 2 - bulletSize / 2,
            y: player.y,
            width: bulletSize,
            height: bulletSize * 2
        });
        playSound('shoot');
    }
    
    function updateBullets() {
        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y -= bulletSpeed;
            
            // Remove bullets that go off screen
            if (bullets[i].y < 0) {
                bullets.splice(i, 1);
            }
        }
    }
    
    function drawBullets() {
        ctx.fillStyle = '#ffff00';
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#ffff00';
        
        bullets.forEach(bullet => {
            ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        });
        
        ctx.shadowBlur = 0;
    }
    
    function spawnEnemy() {
        const x = Math.random() * (GAME_WIDTH - enemySize);
        const y = -enemySize;
        
        // Random enemy type (1-3)
        const type = Math.floor(Math.random() * 3) + 1;
        
        enemies.push({
            x,
            y,
            width: enemySize,
            height: enemySize,
            type,
            health: type,
            speed: enemySpeed
        });
    }
    
    function updateEnemies() {
        for (let i = enemies.length - 1; i >= 0; i--) {
            enemies[i].y += enemies[i].speed;
            
            // Remove enemies that go off screen
            if (enemies[i].y > GAME_HEIGHT) {
                enemies.splice(i, 1);
            }
        }
        
        // Increase difficulty
        if (score > 0 && score % 500 === 0) {
            enemySpeed += 0.2;
            if (enemySpawnRate > 20) {
                enemySpawnRate -= 5;
            }
        }
    }
    
    function drawEnemies() {
        enemies.forEach(enemy => {
            // Different colors for different enemy types
            let color;
            switch (enemy.type) {
                case 1: color = '#ff00ff'; break;
                case 2: color = '#ff6600'; break;
                case 3: color = '#ff0000'; break;
            }
            
            ctx.fillStyle = color;
            ctx.shadowBlur = 8;
            ctx.shadowColor = color;
            
            // Draw enemy
            ctx.beginPath();
            ctx.arc(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width / 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw enemy details
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2 - 5, 3, 0, Math.PI);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(enemy.x + enemy.width / 2 - 6, enemy.y + enemy.height / 2 + 5, 2, 0, Math.PI * 2);
            ctx.arc(enemy.x + enemy.width / 2 + 6, enemy.y + enemy.height / 2 + 5, 2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.shadowBlur = 0;
        });
    }
    
    function checkCollisions() {
        // Bullet-enemy collisions
        for (let i = bullets.length - 1; i >= 0; i--) {
            for (let j = enemies.length - 1; j >= 0; j--) {
                if (
                    bullets[i].x < enemies[j].x + enemies[j].width &&
                    bullets[i].x + bullets[i].width > enemies[j].x &&
                    bullets[i].y < enemies[j].y + enemies[j].height &&
                    bullets[i].y + bullets[i].height > enemies[j].y
                ) {
                    // Hit!
                    enemies[j].health--;
                    
                    if (enemies[j].health <= 0) {
                        // Enemy destroyed
                        score += 100 * enemies[j].type;
                        scoreDisplay.textContent = score;
                        enemies.splice(j, 1);
                        playSound('explosion');
                    }
                    
                    bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        // Player-enemy collisions
        for (let i = enemies.length - 1; i >= 0; i--) {
            if (
                player.x < enemies[i].x + enemies[i].width &&
                player.x + player.width > enemies[i].x &&
                player.y < enemies[i].y + enemies[i].height &&
                player.y + player.height > enemies[i].y
            ) {
                // Game over
                gameOver();
                break;
            }
        }
    }
    
    function gameOver() {
        gameRunning = false;
        
        // Update high score
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('highScore', highScore);
        }
        
        finalScoreDisplay.textContent = `SCORE: ${score} | HIGH: ${highScore}`;
        gameOverScreen.style.display = 'flex';
        playSound('gameover');
    }
});
