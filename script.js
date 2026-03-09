const participantsInput = document.getElementById('participantsInput');
const startButton = document.getElementById('startButton');
const arena = document.getElementById('arena');
const celebration = document.getElementById('celebration');
const winnerText = document.getElementById('winnerText');
const keepButton = document.getElementById('keepButton');
const deleteButton = document.getElementById('deleteButton');

let participants = [];
let elements = [];
let megaknight = null;
let isAnimating = false;

window.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('megaknight_participants');
    if (saved) {
        participantsInput.value = saved;
    }
});

participantsInput.addEventListener('input', () => {
    localStorage.setItem('megaknight_participants', participantsInput.value);
});

// Helpers to get random positions in arena
function getRandomPosition(padding = 50) {
    const rect = arena.getBoundingClientRect();
    const x = padding + Math.random() * (rect.width - padding * 2);
    const y = padding + Math.random() * (rect.height - padding * 2);
    return { x, y };
}

function initializeGame() {
    if (isAnimating) return;

    const lines = participantsInput.value.split('\n').filter(p => p.trim() !== '');
    if (lines.length < 2) {
        alert("Zadej alespoň 2 účastníky!");
        return;
    }

    // Reset arena
    arena.innerHTML = '';
    participants = [...lines];
    elements = [];
    isAnimating = true;

    // Remove guidelines if present
    const guidelines = arena.querySelector('.arena-guidelines');
    if (guidelines) guidelines.remove();

    // Create participant elements
    participants.forEach(name => {
        const el = document.createElement('div');
        el.className = 'participant';
        el.textContent = name;

        const pos = getRandomPosition(80);
        el.style.left = `${pos.x}px`;
        el.style.top = `${pos.y}px`;

        // Save pos for later
        el.dataset.x = pos.x;
        el.dataset.y = pos.y;

        arena.appendChild(el);
        elements.push(el);
    });

    // Create megaknight
    megaknight = document.createElement('div');
    megaknight.className = 'megaknight';
    // Spawn in the middle top initially
    const rect = arena.getBoundingClientRect();
    let currentMkX = rect.width / 2;
    let currentMkY = -150; // Offscreen top

    megaknight.style.left = `${currentMkX}px`;
    megaknight.style.top = `${currentMkY}px`;
    arena.appendChild(megaknight);

    // Initial Drop to arena center
    setTimeout(() => {
        megaknight.style.opacity = '1';
        megaknight.classList.add('jumping-state');
        megaknight.style.transition = 'all 1s cubic-bezier(0.55, 0.085, 0.68, 0.53)';
        currentMkX = rect.width / 2;
        currentMkY = rect.height / 2;
        megaknight.style.left = `${currentMkX}px`;
        megaknight.style.top = `${currentMkY}px`;

        // Wait for drop
        setTimeout(() => {
            megaknight.classList.remove('jumping-state');
            megaknight.classList.add('crushing-state');
            triggerImpact(currentMkX, currentMkY);

            setTimeout(() => {
                megaknight.classList.remove('crushing-state');
            }, 500);

            // Start elimination loop
            setTimeout(() => {
                eliminationLoop(currentMkX, currentMkY);
            }, 1000);
        }, 1000);
    }, 100);
}

function triggerImpact(x, y) {
    // Screen shake
    document.body.classList.remove('shake');
    void document.body.offsetWidth; // trigger reflow
    document.body.classList.add('shake');

    setTimeout(() => {
        document.body.classList.remove('shake');
    }, 400);

    // Dust particle
    const dust = document.createElement('div');
    dust.className = 'impact-dust';
    dust.style.left = `${x}px`;
    dust.style.top = `${y}px`;
    arena.appendChild(dust);

    setTimeout(() => {
        dust.remove();
    }, 600);
}

function eliminationLoop(mkX, mkY) {
    if (elements.length <= 1) {
        // We have a winner!
        finishGame();
        return;
    }

    // Pick a random victim
    const randomIndex = Math.floor(Math.random() * elements.length);
    const target = elements[randomIndex];

    const targetX = parseFloat(target.dataset.x);
    const targetY = parseFloat(target.dataset.y);

    // Calculate distance for jump timing
    const dist = Math.hypot(targetX - mkX, targetY - mkY);
    const jumpDuration = Math.max(0.4, Math.min(1.0, dist / 800)); // cap animation length

    // Animate MegaKnight Jump using JS/CSS transition trick to get arc
    megaknight.style.transition = `left ${jumpDuration}s linear, top ${jumpDuration}s ease-in, transform ${jumpDuration / 2}s ease-out`;

    // Upward arc
    megaknight.classList.add('jumping-state');
    megaknight.classList.remove('crushing-state');
    megaknight.style.transform = `translate(-50%, -50%) scale(1.5)`;

    setTimeout(() => {
        // Downward arc
        megaknight.style.transition = `left ${jumpDuration}s linear, top ${jumpDuration}s ease-in, transform ${jumpDuration / 2}s ease-in`;
        megaknight.style.transform = `translate(-50%, -50%) scale(1)`;
    }, (jumpDuration / 2) * 1000);

    megaknight.style.left = `${targetX}px`;
    megaknight.style.top = `${targetY}px`;

    // Wait for landing
    setTimeout(() => {
        megaknight.classList.remove('jumping-state');
        megaknight.classList.add('crushing-state');
        triggerImpact(targetX, targetY);
        target.classList.add('destroyed');

        // Remove from active elements
        elements.splice(randomIndex, 1);

        setTimeout(() => {
            target.remove();
        }, 300); // Wait for fadeout before removing from DOM

        setTimeout(() => {
            megaknight.classList.remove('crushing-state');
        }, 500); // Revert to standing

        // Next jump after short pause
        setTimeout(() => {
            eliminationLoop(targetX, targetY);
        }, 800);

    }, jumpDuration * 1000);
}

function finishGame() {
    isAnimating = false;
    const winner = elements[0];
    winner.classList.add('winner');

    // Megaknight jumps away or fades out
    megaknight.style.transition = 'opacity 1s, transform 1s';
    megaknight.style.opacity = '0';
    megaknight.style.transform = 'translate(-50%, -50%) scale(2)';

    setTimeout(() => {
        // Show celebration
        winnerText.textContent = winner.textContent;
        celebration.classList.remove('hidden');
    }, 2000);
}

startButton.addEventListener('click', initializeGame);

function closeCelebration() {
    celebration.classList.add('hidden');
    arena.innerHTML = '<div class="arena-guidelines">Zadejte jména a spusťte hru</div>';
    isAnimating = false;
}

keepButton.addEventListener('click', closeCelebration);

deleteButton.addEventListener('click', () => {
    const winnerName = winnerText.textContent;
    let lines = participantsInput.value.split('\n');
    const index = lines.indexOf(winnerName);
    if (index !== -1) {
        lines.splice(index, 1);
        participantsInput.value = lines.join('\n');
        // Update LocalStorage after modifying
        localStorage.setItem('megaknight_participants', participantsInput.value);
    }
    closeCelebration();
});
