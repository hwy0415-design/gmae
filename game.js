// ==========================================
// RHYTHM SOUL
// 2D Rhythm Action Roguelike
// ==========================================


// ------------------------------------------
// 1. 기본 설정
// ------------------------------------------

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const WORLD_W = 1500;
const WORLD_H = 900;

const BPM = 110;
const BEAT_INTERVAL = 60000 / BPM;

let screen = "menu";
let paused = false;

let roomIndex = 0;
let route = [];

let score = 0;
let coins = 4;

let combo = 0;
let special = 0;

let soundEnabled = true;

let lastFrame = 0;
let hudTimer = 0;


// ------------------------------------------
// 2. 플레이어 데이터
// ------------------------------------------

const player = {

    x: 180,
    y: WORLD_H / 2,

    radius: 17,

    hp: 100,
    maxHp: 100,

    speed: 230,

    attackPower: 10,
    attackRange: 210,

    attackCooldown: 0,
    dashCooldown: 0,
    dashTimer: 0,

    invulnerable: 0,

    lastDirX: 1,
    lastDirY: 0
};


// ------------------------------------------
// 3. 카메라
// ------------------------------------------

const camera = {
    x: 0,
    y: 0
};


// ------------------------------------------
// 4. 게임 오브젝트
// ------------------------------------------

let enemies = [];
let bullets = [];
let effects = [];

let currentRoom = "normal";
let roomClear = false;


// ------------------------------------------
// 5. 입력 데이터
// ------------------------------------------

const keys = new Set();

const input = {
    x: 0,
    y: 0
};


// ==========================================
// 6. 공통 UI 함수
// ==========================================

const $ = (id) => document.getElementById(id);


function openModal(title, description, buttons) {

    paused = true;

    $("modalTitle").textContent = title;

    $("modalDescription").textContent =
        description;

    const buttonArea = $("modalButtons");

    buttonArea.innerHTML = "";

    buttons.forEach((item) => {

        const button = document.createElement("button");

        button.className = "modal-button";
        button.textContent = item.label;

        button.addEventListener("click", item.action);

        buttonArea.appendChild(button);

    });

    $("modal").classList.remove("hidden");
}


function closeModal() {

    $("modal").classList.add("hidden");

    paused = false;
}


// ==========================================
// 7. 사운드 및 리듬 시스템
// ==========================================

let audioContext = null;
let metronomeTimer = null;

let beatStart = 0;


function playBeatSound() {

    if (!soundEnabled) return;

    if (!audioContext) return;

    const oscillator =
        audioContext.createOscillator();

    const gain =
        audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(
        0.04,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.07
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.08);
}


async function startMetronome() {

    try {

        if (!audioContext) {

            audioContext =
                new (window.AudioContext ||
                window.webkitAudioContext)();

        }

        await audioContext.resume();

        clearInterval(metronomeTimer);

        beatStart = performance.now();

        playBeatSound();

        metronomeTimer = setInterval(() => {

            beatStart += BEAT_INTERVAL;

            playBeatSound();

        }, BEAT_INTERVAL);

    } catch (error) {

        console.log("오디오를 실행할 수 없습니다.", error);

    }
}


function getRhythmGrade() {

    const now = performance.now();

    const elapsed = now - beatStart;

    const phase =
        ((elapsed % BEAT_INTERVAL) + BEAT_INTERVAL)
        % BEAT_INTERVAL;

    const distance = Math.min(
        phase,
        BEAT_INTERVAL - phase
    );

    if (distance <= 65) {
        return "PERFECT";
    }

    if (distance <= 125) {
        return "GREAT";
    }

    if (distance <= 190) {
        return "GOOD";
    }

    return "MISS";
}


// ==========================================
// 8. 던전 생성 시스템
// ==========================================

function shuffle(array) {

    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] =
            [result[j], result[i]];

    }

    return result;
}


function createDungeon() {

    const middleRooms = [

        "normal",
        "normal",

        Math.random() < 0.5
            ? "treasure"
            : "shop",

        Math.random() < 0.5
            ? "treasure"
            : "shop"

    ];

    return [
        ...shuffle(middleRooms),
        "boss"
    ];

}


// ==========================================
// 9. 적 생성 시스템
// ==========================================

function createEnemy(x, y, type = "normal") {

    if (type === "boss") {

        return {

            x,
            y,

            radius: 48,

            hp: 140,
            maxHp: 140,

            speed: 90,

            damage: 18,

            type: "boss",

            shootTimer: 1,

            contactTimer: 0

        };

    }

    return {

        x,
        y,

        radius: 21,

        hp: 30,
        maxHp: 30,

        speed: 105 + Math.random() * 25,

        damage: 10,

        type: "normal",

        contactTimer: 0

    };

}


function spawnEnemies() {

    enemies = [];
    bullets = [];

    if (currentRoom === "boss") {

        enemies.push(
            createEnemy(
                1120,
                WORLD_H / 2,
                "boss"
            )
        );

        return;
    }

    if (currentRoom === "normal") {

        const enemyCount = 3 +
            Math.floor(Math.random() * 2);

        for (let i = 0; i < enemyCount; i++) {

            enemies.push(
                createEnemy(

                    650 + Math.random() * 550,

                    180 + Math.random() * 540,

                    "normal"

                )
            );

        }

    }

}


// ==========================================
// 10. 게임 시작 및 방 입장
// ==========================================

function startGame() {

    player.hp = player.maxHp;

    player.x = 180;
    player.y = WORLD_H / 2;

    player.attackPower = 10;

    player.attackCooldown = 0;
    player.dashCooldown = 0;

    score = 0;
    coins = 4;

    combo = 0;
    special = 0;

    roomIndex = 0;

    route = createDungeon();

    screen = "playing";

    closeModal();

    startMetronome();

    enterRoom();

}


function enterRoom() {

    currentRoom = route[roomIndex];

    player.x = 180;
    player.y = WORLD_H / 2;

    roomClear = false;

    effects = [];

    spawnEnemies();

    $("roomInfo").textContent =
        `ROOM ${roomIndex + 1} / ${route.length}`;

    if (currentRoom === "treasure") {

        openTreasureRoom();

    }

    else if (currentRoom === "shop") {

        openShopRoom();

    }

    else if (currentRoom === "boss") {

        console.log("보스 등장");

    }

}


// ==========================================
// 11. 보물방
// ==========================================

function openTreasureRoom() {

    openModal(

        "TREASURE ROOM",

        "보물을 선택해 전투 능력을 강화하라.",

        [

            {
                label: "HEART FRAGMENT +30 HP",

                action: () => {

                    player.hp = Math.min(
                        player.maxHp,
                        player.hp + 30
                    );

                    finishSpecialRoom();

                }

            },

            {
                label: "SHARP BLADE 공격력 +3",

                action: () => {

                    player.attackPower += 3;

                    finishSpecialRoom();

                }

            },

            {
                label: "GOLD BAG +5 COINS",

                action: () => {

                    coins += 5;

                    finishSpecialRoom();

                }

            }

        ]

    );

}


function finishSpecialRoom() {

    roomClear = true;

    closeModal();

}


// ==========================================
// 12. 상점 시스템
// ==========================================

function openShopRoom() {

    showShop();

}


function showShop() {

    openModal(

        "DARK SHOP",

        `현재 보유 코인: ${coins}`,

        [

            {

                label: "회복 포션 - 3 COINS",

                action: () => {

                    if (coins >= 3) {

                        coins -= 3;

                        player.hp = Math.min(
                            player.maxHp,
                            player.hp + 35
                        );

                    }

                    showShop();

                }

            },

            {

                label: "공격 강화 - 5 COINS",

                action: () => {

                    if (coins >= 5) {

                        coins -= 5;

                        player.attackPower += 3;

                    }

                    showShop();

                }

            },

            {

                label: "상점 나가기",

                action: () => {

                    finishSpecialRoom();

                }

            }

        ]

    );

}


// ==========================================
// 13. 플레이어 공격
// ==========================================

function attack() {

    if (screen !== "playing" || paused) return;

    if (player.attackCooldown > 0) return;

    player.attackCooldown = 0.3;

    const grade = getRhythmGrade();

    $("gradeText").textContent = grade;

    const damageMultiplier = {

        PERFECT: 2.0,

        GREAT: 1.5,

        GOOD: 1.0,

        MISS: 0

    };

    if (grade === "MISS") {

        combo = 0;

        return;

    }

    combo++;

    special = Math.min(
        100,
        special + 10
    );

    const multiplier =
        damageMultiplier[grade];

    let target = null;
    let closest = Infinity;

    enemies.forEach((enemy) => {

        const dx = enemy.x - player.x;
        const dy = enemy.y - player.y;

        const distance = Math.hypot(dx, dy);

        if (
            distance < player.attackRange &&
            distance < closest
        ) {

            closest = distance;
            target = enemy;

        }

    });

    if (target) {

        const damage =
            player.attackPower * multiplier;

        target.hp -= damage;

        score += Math.floor(damage);

        effects.push({

            x: target.x,
            y: target.y,

            timer: 0.2,

            text: grade

        });

        if (target.hp <= 0) {

            defeatEnemy(target);

        }

    }

    $("comboText").textContent =
        `COMBO ${combo}`;

}


// ==========================================
// 14. 적 처치
// ==========================================

function defeatEnemy(enemy) {

    enemies = enemies.filter(
        item => item !== enemy
    );

    score += enemy.type === "boss" ? 500 : 50;

    coins += enemy.type === "boss" ? 5 : 1;

    checkRoomClear();

}


// ==========================================
// 15. 특수 스킬
// ==========================================

function useSkill() {

    if (screen !== "playing" || paused) return;

    if (special < 100) return;

    special = 0;

    const skillRange = 340;

    enemies.forEach((enemy) => {

        const distance = Math.hypot(
            enemy.x - player.x,
            enemy.y - player.y
        );

        if (distance <= skillRange) {

            enemy.hp -= player.attackPower * 4;

        }

    });

    effects.push({

        x: player.x,
        y: player.y,

        timer: 0.55,

        text: "SPECIAL"

    });

    enemies
        .filter(enemy => enemy.hp <= 0)
        .forEach(enemy => defeatEnemy(enemy));

}


// ==========================================
// 16. 대시
// ==========================================

function dash() {

    if (screen !== "playing" || paused) return;

    if (player.dashCooldown > 0) return;

    player.dashTimer = 0.18;
    player.dashCooldown = 1.0;

}


// ==========================================
// 17. 플레이어 피해 처리
// ==========================================

function takeDamage(amount) {

    if (player.invulnerable > 0) return;

    player.hp -= amount;

    player.invulnerable = 0.8;

    combo = 0;

    if (player.hp <= 0) {

        player.hp = 0;

        gameOver();

    }

}


function gameOver() {

    screen = "gameover";

    clearInterval(metronomeTimer);

    openModal(

        "GAME OVER",

        `최종 점수: ${score}`,

        [

            {

                label: "다시 도전하기",

                action: () => startGame()

            }

        ]

    );

}


function victory() {

    screen = "victory";

    clearInterval(metronomeTimer);

    openModal(

        "RHYTHM SOUL",

        `던전 정복 성공! 최종 점수: ${score}`,

        [

            {

                label: "새로운 던전 도전",

                action: () => startGame()

            }

        ]

    );

}


// ==========================================
// 18. 방 클리어 확인
// ==========================================

function checkRoomClear() {

    if (enemies.length === 0) {

        roomClear = true;

    }

}


// ==========================================
// 19. 플레이어 이동
// ==========================================

function updatePlayer(dt) {

    let moveX = input.x;
    let moveY = input.y;

    if (keys.has("ArrowLeft") || keys.has("a")) {
        moveX -= 1;
    }

    if (keys.has("ArrowRight") || keys.has("d")) {
        moveX += 1;
    }

    if (keys.has("ArrowUp") || keys.has("w")) {
        moveY -= 1;
    }

    if (keys.has("ArrowDown") || keys.has("s")) {
        moveY += 1;
    }

    const length = Math.hypot(moveX, moveY);

    if (length > 1) {

        moveX /= length;
        moveY /= length;

    }

    if (length > 0.05) {

        player.lastDirX = moveX;
        player.lastDirY = moveY;

    }

    let speed = player.speed;

    if (player.dashTimer > 0) {

        speed *= 3;

        player.dashTimer -= dt;

        moveX = player.lastDirX;
        moveY = player.lastDirY;

    }

    player.x += moveX * speed * dt;
    player.y += moveY * speed * dt;

    // 벽 충돌

    player.x = Math.max(
        95,
        Math.min(WORLD_W - 95, player.x)
    );

    player.y = Math.max(
        95,
        Math.min(WORLD_H - 95, player.y)
    );

    // 쿨타임 감소

    player.attackCooldown = Math.max(
        0,
        player.attackCooldown - dt
    );

    player.dashCooldown = Math.max(
        0,
        player.dashCooldown - dt
    );

    player.invulnerable = Math.max(
        0,
        player.invulnerable - dt
    );

}


// ==========================================
// 20. 적 AI
// ==========================================

function updateEnemies(dt) {

    enemies.forEach((enemy) => {

        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;

        const distance = Math.max(
            1,
            Math.hypot(dx, dy)
        );

        const directionX = dx / distance;
        const directionY = dy / distance;

        // 일반 적 이동

        if (enemy.type === "normal") {

            enemy.x +=
                directionX * enemy.speed * dt;

            enemy.y +=
                directionY * enemy.speed * dt;

        }

        // 보스 AI

        if (enemy.type === "boss") {

            if (distance > 250) {

                enemy.x +=
                    directionX * enemy.speed * dt;

                enemy.y +=
                    directionY * enemy.speed * dt;

            }

            enemy.shootTimer -= dt;

            if (enemy.shootTimer <= 0) {

                enemy.shootTimer = 1.2;

                bullets.push({

                    x: enemy.x,
                    y: enemy.y,

                    vx: directionX * 260,
                    vy: directionY * 260,

                    radius: 9,

                    damage: 12

                });

            }

        }

        // 플레이어와 적의 접촉

        enemy.contactTimer = Math.max(
            0,
            enemy.contactTimer - dt
        );

        if (
            distance <
            enemy.radius + player.radius
        ) {

            if (enemy.contactTimer <= 0) {

                enemy.contactTimer = 0.8;

                takeDamage(enemy.damage);

            }

        }

    });

}


// ==========================================
// 21. 적 투사체
// ==========================================

function updateBullets(dt) {

    bullets.forEach((bullet) => {

        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;

        const distance = Math.hypot(
            bullet.x - player.x,
            bullet.y - player.y
        );

        if (
            distance <
            bullet.radius + player.radius
        ) {

            takeDamage(bullet.damage);

            bullet.remove = true;

        }

    });

    bullets = bullets.filter(
        bullet => !bullet.remove &&
        bullet.x > 0 &&
        bullet.x < WORLD_W &&
        bullet.y > 0 &&
        bullet.y < WORLD_H
    );

}


// ==========================================
// 22. 카메라 이동
// ==========================================

function updateCamera(dt) {

    const targetX = Math.max(
        0,
        Math.min(
            WORLD_W - W,
            player.x - W / 2
        )
    );

    const targetY = Math.max(
        0,
        Math.min(
            WORLD_H - H,
            player.y - H / 2
        )
    );

    camera.x +=
        (targetX - camera.x) * Math.min(1, dt * 5);

    camera.y +=
        (targetY - camera.y) * Math.min(1, dt * 5);

}


// ==========================================
// 23. 다음 방 이동
// ==========================================

function checkDoor() {

    if (!roomClear) return;

    const doorX = WORLD_W - 125;
    const doorY = WORLD_H / 2;

    const distance = Math.hypot(
        player.x - doorX,
        player.y - doorY
    );

    if (distance < 65) {

        if (roomIndex >= route.length - 1) {

            victory();

        }

        else {

            roomIndex++;

            enterRoom();

        }

    }

}


// ==========================================
// 24. 전체 게임 업데이트
// ==========================================

function update(dt) {

    if (screen !== "playing" || paused) return;

    updatePlayer(dt);

    updateEnemies(dt);

    updateBullets(dt);

    updateCamera(dt);

    checkDoor();

    effects.forEach((effect) => {

        effect.timer -= dt;

    });

    effects = effects.filter(
        effect => effect.timer > 0
    );

    hudTimer += dt;

    if (hudTimer > 0.1) {

        updateHUD();

        hudTimer = 0;

    }

}


// ==========================================
// 25. 상태창 업데이트
// ==========================================

function updateHUD() {

    $("hpFill").style.width =
        `${player.hp / player.maxHp * 100}%`;

    $("hpText").textContent =
        `${Math.ceil(player.hp)} / ${player.maxHp}`;

    $("specialFill").style.width =
        `${special}%`;

    $("specialText").textContent =
        `${special}%`;

    $("comboText").textContent =
        `COMBO ${combo}`;

    $("scoreInfo").textContent =
        `SCORE ${score}`;

}


// ==========================================
// 26. 배경 그리기
// ==========================================

function drawFloor() {

    ctx.fillStyle = "#101022";

    ctx.fillRect(0, 0, W, H);

    const tileSize = 80;

    const startX =
        Math.floor(camera.x / tileSize) * tileSize;

    const startY =
        Math.floor(camera.y / tileSize) * tileSize;

    for (
        let x = startX;
        x < camera.x + W;
        x += tileSize
    ) {

        for (
            let y = startY;
            y < camera.y + H;
            y += tileSize
        ) {

            const sx = x - camera.x;
            const sy = y - camera.y;

            ctx.fillStyle =
                ((x / tileSize + y / tileSize) % 2 === 0)
                ? "#17172b"
                : "#1c1a31";

            ctx.fillRect(
                sx,
                sy,
                tileSize - 2,
                tileSize - 2
            );

        }

    }

}


// ==========================================
// 27. 벽과 출구 그리기
// ==========================================

function drawRoom() {

    ctx.save();

    ctx.translate(
        -camera.x,
        -camera.y
    );

    // 바깥 벽

    ctx.strokeStyle = "#8364bd";
    ctx.lineWidth = 14;

    ctx.strokeRect(
        70,
        70,
        WORLD_W - 140,
        WORLD_H - 140
    );

    // 방 이름

    ctx.fillStyle = "#a49acb";

    ctx.font = "bold 24px Arial";

    ctx.fillText(
        currentRoom.toUpperCase(),
        110,
        130
    );

    // 출구

    const doorX = WORLD_W - 125;
    const doorY = WORLD_H / 2;

    ctx.fillStyle = roomClear
        ? "#b75cff"
        : "#433950";

    ctx.fillRect(
        doorX - 22,
        doorY - 55,
        44,
        110
    );

    ctx.strokeStyle = roomClear
        ? "#e5a4ff"
        : "#74647c";

    ctx.lineWidth = 5;

    ctx.strokeRect(
        doorX - 22,
        doorY - 55,
        44,
        110
    );

    ctx.restore();

}


// ==========================================
// 28. 적 그리기
// ==========================================

function drawEnemies() {

    enemies.forEach((enemy) => {

        const x = enemy.x - camera.x;
        const y = enemy.y - camera.y;

        ctx.fillStyle =
            enemy.type === "boss"
            ? "#9b36c4"
            : "#be456a";

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            enemy.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

        // 눈

        ctx.fillStyle = "#ffffff";

        ctx.fillRect(
            x - 9,
            y - 5,
            5,
            5
        );

        ctx.fillRect(
            x + 4,
            y - 5,
            5,
            5
        );

        // 체력 게이지

        const barWidth =
            enemy.type === "boss" ? 110 : 45;

        ctx.fillStyle = "#29212c";

        ctx.fillRect(
            x - barWidth / 2,
            y - enemy.radius - 16,
            barWidth,
            6
        );

        ctx.fillStyle = "#ff4e70";

        ctx.fillRect(
            x - barWidth / 2,
            y - enemy.radius - 16,
            barWidth *
            Math.max(0, enemy.hp / enemy.maxHp),
            6
        );

    });

}


// ==========================================
// 29. 플레이어 그리기
// ==========================================

function drawPlayer() {

    const x = player.x - camera.x;
    const y = player.y - camera.y;

    // 무적 상태 깜빡임

    if (
        player.invulnerable > 0 &&
        Math.floor(performance.now() / 80) % 2 === 0
    ) {
        return;
    }

    // 그림자

    ctx.fillStyle = "#080812";

    ctx.beginPath();

    ctx.ellipse(
        x,
        y + 15,
        18,
        8,
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // 몸

    ctx.fillStyle = "#5a4da0";

    ctx.fillRect(
        x - 13,
        y - 12,
        26,
        30
    );

    // 머리

    ctx.fillStyle = "#e7d5c7";

    ctx.fillRect(
        x - 11,
        y - 23,
        22,
        17
    );

    // 눈

    ctx.fillStyle = "#25213b";

    ctx.fillRect(
        x - 7,
        y - 17,
        4,
        3
    );

    ctx.fillRect(
        x + 3,
        y - 17,
        4,
        3
    );

}


// ==========================================
// 30. 투사체 그리기
// ==========================================

function drawBullets() {

    bullets.forEach((bullet) => {

        ctx.fillStyle = "#db65ff";

        ctx.beginPath();

        ctx.arc(
            bullet.x - camera.x,
            bullet.y - camera.y,
            bullet.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

}


// ==========================================
// 31. 공격 효과 그리기
// ==========================================

function drawEffects() {

    effects.forEach((effect) => {

        const x = effect.x - camera.x;
        const y = effect.y - camera.y;

        ctx.globalAlpha = Math.max(
            0,
            effect.timer / 0.55
        );

        ctx.fillStyle = "#fff1a8";

        ctx.font = "bold 18px Arial";

        ctx.textAlign = "center";

        ctx.fillText(
            effect.text,
            x,
            y - 35
        );

        ctx.globalAlpha = 1;

    });

}


// ==========================================
// 32. 게임 렌더링
// ==========================================

function render() {

    ctx.clearRect(
        0,
        0,
        W,
        H
    );

    drawFloor();

    if (screen !== "menu") {

        drawRoom();

        drawBullets();

        drawEnemies();

        drawPlayer();

        drawEffects();

    }

}


// ==========================================
// 33. 게임 반복 실행
// ==========================================

function gameLoop(timestamp) {

    const dt = Math.min(
        (timestamp - lastFrame) / 1000,
        0.04
    );

    lastFrame = timestamp;

    update(dt);

    render();

    requestAnimationFrame(gameLoop);

}


// ==========================================
// 34. 키보드 조작
// ==========================================

window.addEventListener("keydown", (event) => {

    const key = event.key.toLowerCase();

    keys.add(key);

    if (
        event.code === "Space" &&
        !event.repeat
    ) {

        event.preventDefault();

        attack();

    }

    if (
        key === "shift" &&
        !event.repeat
    ) {

        dash();

    }

    if (
        key === "e" &&
        !event.repeat
    ) {

        useSkill();

    }

});


window.addEventListener("keyup", (event) => {

    keys.delete(
        event.key.toLowerCase()
    );

});


// ==========================================
// 35. 모바일 조이스틱
// ==========================================

const joystick = $("joystick");
const knob = $("joystickKnob");

let joystickPointer = null;


function moveJoystick(event) {

    const rect = joystick.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const maxDistance = rect.width * 0.32;

    const distance = Math.hypot(dx, dy);

    if (distance > maxDistance) {

        dx = dx / distance * maxDistance;
        dy = dy / distance * maxDistance;

    }

    input.x = dx / maxDistance;
    input.y = dy / maxDistance;

    knob.style.transform =
        `translate(${dx}px, ${dy}px)`;

}


function resetJoystick() {

    input.x = 0;
    input.y = 0;

    knob.style.transform =
        "translate(0px, 0px)";

}


joystick.addEventListener("pointerdown", (event) => {

    event.preventDefault();

    joystickPointer = event.pointerId;

    joystick.setPointerCapture(event.pointerId);

    moveJoystick(event);

});


joystick.addEventListener("pointermove", (event) => {

    if (event.pointerId !== joystickPointer) return;

    moveJoystick(event);

});


joystick.addEventListener("pointerup", (event) => {

    if (event.pointerId !== joystickPointer) return;

    joystickPointer = null;

    resetJoystick();

});


joystick.addEventListener("pointercancel", () => {

    joystickPointer = null;

    resetJoystick();

});


// ==========================================
// 36. 모바일 버튼 연결
// ==========================================

$("attackButton").addEventListener(
    "pointerdown",
    (event) => {

        event.preventDefault();

        attack();

    }
);


$("dashButton").addEventListener(
    "pointerdown",
    (event) => {

        event.preventDefault();

        dash();

    }
);


$("skillButton").addEventListener(
    "pointerdown",
    (event) => {

        event.preventDefault();

        useSkill();

    }
);


// ==========================================
// 37. 사운드 설정
// ==========================================

$("soundBtn").addEventListener("click", () => {

    soundEnabled = !soundEnabled;

    $("soundBtn").textContent =
        soundEnabled ? "SOUND ON" : "SOUND OFF";

});


// ==========================================
// 38. 처음 실행
// ==========================================

openModal(

    "RHYTHM SOUL",

    "리듬에 맞춰 공격하고, 무작위 던전을 돌파하라.",

    [

        {

            label: "START GAME",

            action: () => startGame()

        }

    ]

);


requestAnimationFrame(gameLoop);
