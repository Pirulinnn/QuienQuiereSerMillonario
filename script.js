const questions = [
    {
        question: "¿Cuál es el color que resulta de mezclar azul y amarillo?",
        options: ["Rojo", "Verde", "Morado", "Naranja"],
        answer: 1
    },
    {
        question: "¿En qué continente se encuentra Egipto?",
        options: ["Europa", "América", "África", "Asia"],
        answer: 2
    },
    {
        question: "¿Cuál es el idioma más hablado del mundo por número total de hablantes?",
        options: ["Chino Mandarín", "Inglés", "Español", "Hindi"],
        answer: 0
    },
    {
        question: "¿Cuál es el océano más grande del mundo?",
        options: ["Atlántico", "Índico", "Ártico", "Pacífico"],
        answer: 3
    },
    {
        question: "¿Cuál es el planeta más cercano al Sol?",
        options: ["Mercurio", "Venus", "Tierra", "Marte"],
        answer: 0
    },
    {
        question: "¿Qué partícula subatómica tiene carga negativa?",
        options: ["Protón", "Neutrón", "Electrón", "Fotón"],
        answer: 2
    },
    {
        question: "¿Cuál es el metal cuyo símbolo químico es “Fe”?",
        options: ["Plata", "Oro", "Cobre", "Hierro"],
        answer: 3
    },
    {
        question: "¿Cuál es la capital de Australia?",
        options: ["Sídney", "Melbourne", "Canberra", "Brisbane"],
        answer: 2
    },
    {
        question: "¿Qué órgano del cuerpo humano produce la insulina?",
        options: ["Hígado", "Páncreas", "Riñón", "Estómago"],
        answer: 1
    },
    {
        question: "¿Cuántas veces puedes restar 1 a 100?",
        options: ["1", "100", "99", "Infinitas"],
        answer: 0
    },
    {
        question: "¿En qué año comenzó la Segunda Guerra Mundial?",
        options: ["1914", "1939", "1945", "1950"],
        answer: 1
    },
    {
        question: "¿En qué año llegó el hombre a la Luna?",
        options: ["1965", "1969", "1972", "1980"],
        answer: 1
    },
    {
        question: "¿Cuál es el elemento químico más abundante en el universo?",
        options: ["Oxígeno", "Helio", "Hidrógeno", "Carbono"],
        answer: 2
    },
    {
        question: "¿Cuál es el idioma oficial más hablado en Suiza?",
        options: ["Alemán", "Francés", "Italiano", "Rumano"],
        answer: 0
    },
    {
        question: "¿Qué científico formuló las leyes del movimiento?",
        options: ["Isaac Newton", "Albert Einstein", "Stephen Hawking", "Nikola Tesla"],
        answer: 0
    }
];

const prizes = [
    "1.000.000", "500.000", "250.000", "125.000", "64.000",
    "32.000", "16.000", "8.000", "4.000", "2.000",
    "1.000", "500", "300", "200", "100"
];



let currentLevel = 0;
let score = 0;
let playerName = "Invitado";
let usedLifelines = {
    "5050": false,
    "friend": false,
    "audience": false
};
let lifelineUsedThisQuestion = false;

// Gestor de Sonidos
const audioManager = {
    sounds: {
        ambient: new Audio('audio/ambient.mp3'),
        correct: new Audio('audio/correct.mp3'),
        wrong: new Audio('audio/wrong.mp3'),
        suspense: new Audio('audio/suspense.mp3'),
        lifeline: new Audio('audio/lifeline.mp3'),
        winMillion: new Audio('audio/win_million.mp3'),
        lossDramatic: new Audio('audio/loss_dramatic.mp3'),
        questionIntro: new Audio('audio/question_intro.mp3')
    },

    play(soundName, loop = false) {
        const sound = this.sounds[soundName];
        if (sound) {
            sound.loop = loop;
            sound.currentTime = 0;
            sound.play().catch(e => console.log("Audio play blocked: " + e.message));
        }
    },

    stop(soundName) {
        const sound = this.sounds[soundName];
        if (sound) {
            sound.pause();
            sound.currentTime = 0;
        }
    },

    stopAll() {
        Object.values(this.sounds).forEach(s => {
            s.pause();
            s.currentTime = 0;
        });
    }
};

const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const prizeList = document.getElementById('prize-list');
const walkAwayBtn = document.getElementById('walk-away');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');

function initGame() {
    renderPrizes();
    setupLifelines();

    // Configurar botón de inicio y validación
    const startBtn = document.getElementById('start-game-btn');
    const nameInput = document.getElementById('player-name-input');
    const welcomeModal = document.getElementById('welcome-modal');

    // Solo permitir letras y espacios
    nameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    });

    startBtn.addEventListener('click', () => {
        const name = nameInput.value.trim();
        if (name !== "") {
            playerName = name;
            welcomeModal.classList.remove('show');

            // Iniciar audio y primera pregunta
            audioManager.play('ambient', true);
            loadQuestion();
        } else {
            nameInput.style.borderColor = "var(--incorrect-color)";
            nameInput.placeholder = "Por favor, ingresa un nombre válido";
        }
    });

    walkAwayBtn.addEventListener('click', () => {
        gameOver(`Te has retirado voluntariamente.`, true);
    });
}

function renderPrizes() {
    prizeList.innerHTML = '';
    const reversedPrizes = [...prizes].reverse();
    reversedPrizes.forEach((prize, index) => {
        const li = document.createElement('li');
        li.className = 'prize-item';
        if (index === currentLevel) li.classList.add('active');
        if (index === 4 || index === 9 || index === 14) li.classList.add('safety');

        li.innerHTML = `<span>${index + 1}</span> <span class="money">$${prize}</span>`;
        prizeList.prepend(li);
    });
}

function loadQuestion() {
    // Detener sonidos previos
    audioManager.stopAll();

    // Reproducir Intro de pregunta primero
    audioManager.play('questionIntro');

    // Iniciar ambiente cuando termine la intro
    audioManager.sounds.questionIntro.onended = () => {
        audioManager.play('ambient', true);
    };

    // Fallback: si la intro es muy larga o falla, iniciar ambient tras 5s
    setTimeout(() => {
        if (audioManager.sounds.ambient.paused) {
            audioManager.play('ambient', true);
        }
    }, 5000);

    const q = questions[currentLevel];
    questionText.textContent = q.question;
    optionsContainer.innerHTML = '';

    q.options.forEach((opt, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="prefix">${String.fromCharCode(65 + index)}:</span> <span class="text">${opt}</span>`;
        btn.onclick = () => selectOption(index, btn);
        optionsContainer.appendChild(btn);
    });

    lifelineUsedThisQuestion = false;
    updatePrizeHighlight();
}

function updatePrizeHighlight() {
    const items = document.querySelectorAll('.prize-item');
    items.forEach((item, idx) => {
        // La lista está invertida visualmente, así que calculamos el índice real
        const reverseIdx = items.length - 1 - idx;
        item.classList.toggle('active', reverseIdx === currentLevel);
    });
}

let selectedOptionBtn = null;

function selectOption(selectedIndex, btn) {
    if (selectedOptionBtn !== null) return; // Previene selecciones multiples

    selectedOptionBtn = btn;
    const optionBtns = document.querySelectorAll('.option-btn');

    // Deshabilitar todos los botones para evitar doble clic
    optionBtns.forEach(b => b.disabled = true);
    btn.classList.add('selected');
    btn.classList.add('confirming');

    // Sonido de suspenso al elegir
    audioManager.stop('ambient');
    audioManager.play('suspense', true);

    setTimeout(() => {
        checkAnswer(selectedIndex);
    }, 3000); // 3 seconds of suspenseful blinking
}

function checkAnswer(selectedIndex) {
    const q = questions[currentLevel];
    const optionBtns = document.querySelectorAll('.option-btn');

    audioManager.stop('suspense'); // Stop suspense sound
    selectedOptionBtn.classList.remove('confirming');

    if (selectedIndex === q.answer) {
        selectedOptionBtn.classList.remove('selected');
        selectedOptionBtn.classList.add('correct');
        audioManager.play('correct'); // Play correct sound

        setTimeout(() => {
            if (currentLevel === questions.length - 1) {
                audioManager.stopAll();
                audioManager.play('winMillion'); // Play win million sound
                gameOver("¡FELICIDADES! ¡ERES MILLONARIO!", true);
            } else {
                currentLevel++;
                selectedOptionBtn = null;
                loadQuestion();
            }
        }, 3500);

    } else {
        selectedOptionBtn.classList.remove('selected');
        selectedOptionBtn.classList.add('incorrect');
        optionBtns[q.answer].classList.add('correct');
        audioManager.stopAll();
        audioManager.play('wrong'); // Play wrong sound

        setTimeout(() => {
            audioManager.play('lossDramatic'); // Play dramatic loss sound
            gameOver("Respuesta incorrecta. Fin del juego.", false);
        }, 3500);
    }
}

function gameOver(title, isWin) {
    audioManager.stopAll();
    if (isWin) {
        if (currentLevel === questions.length - 1) {
            audioManager.play('winMillion');
        } else {
            audioManager.play('correct');
        }
    } else {
        audioManager.play('lossDramatic');
    }

    modalTitle.textContent = isWin ? `¡Felicidades, ${playerName.toUpperCase()}!` : `FIN DEL JUEGO`;

    let earnedMoney = "0";
    if (isWin) {
        earnedMoney = prizes[prizes.length - 1 - currentLevel] || prizes[0];
    } else {
        // Lógica de seguros
        if (currentLevel >= 10) earnedMoney = prizes[prizes.length - 10]; // Seguro nivel 10
        else if (currentLevel >= 5) earnedMoney = prizes[prizes.length - 5]; // Seguro nivel 5
    }

    modalMessage.textContent = isWin
        ? `${playerName}, ¡has ganado el premio máximo de $${earnedMoney}!`
        : `${playerName}, lo sentimos. Te llevas a casa: $${earnedMoney}`;
    modalOverlay.classList.add('show');
}

// COMODINES (LIFELINES)
function setupLifelines() {
    document.getElementById('lifeline-5050').onclick = use5050;
    document.getElementById('lifeline-friend').onclick = useFriend;
    document.getElementById('lifeline-audience').onclick = useAudience;
}

function showLifelineModal(title, message) {
    document.getElementById('lifeline-title').textContent = title;
    document.getElementById('lifeline-content').innerHTML = message;
    document.getElementById('lifeline-modal').classList.add('show');
}

function use5050() {
    if (usedLifelines['5050']) return;
    if (lifelineUsedThisQuestion) {
        showLifelineModal("Comodín Bloqueado", "Solo puedes usar un comodín por pregunta.");
        return;
    }

    audioManager.play('lifeline');
    lifelineUsedThisQuestion = true;
    const q = questions[currentLevel];
    const btns = Array.from(document.querySelectorAll('.option-btn'));

    const incorrectIndices = btns
        .map((_, index) => index)
        .filter(index => index !== q.answer);

    const toRemove = incorrectIndices
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);

    toRemove.forEach(index => {
        btns[index].style.display = 'none';
    });

    document.getElementById('lifeline-5050').disabled = true;
    usedLifelines['5050'] = true;
}

function useFriend() {
    if (lifelineUsedThisQuestion) {
        showLifelineModal("Comodín Bloqueado", "Solo puedes usar un comodín por pregunta.");
        return;
    }

    audioManager.play('lifeline');
    lifelineUsedThisQuestion = true;
    const q = questions[currentLevel];
    const correctLetter = String.fromCharCode(65 + q.answer);

    showLifelineModal("📞 Llamada a un Amigo", `Tu amigo dice: <br><br><strong>"Estoy un 80% seguro de que la respuesta correcta es la ${correctLetter}"</strong>`);

    document.getElementById('lifeline-friend').disabled = true;
    usedLifelines.friend = true;
}

function useAudience() {
    if (lifelineUsedThisQuestion) {
        showLifelineModal("Comodín Bloqueado", "Solo puedes usar un comodín por pregunta.");
        return;
    }

    audioManager.play('lifeline');
    lifelineUsedThisQuestion = true;
    const q = questions[currentLevel];
    let results = [0, 0, 0, 0];

    // Probabilidades: Mayor para la correcta
    results[q.answer] = Math.floor(Math.random() * 31) + 50; // 50% - 80%

    let remaining = 100 - results[q.answer];
    let incorrectIndices = [0, 1, 2, 3].filter(idx => idx !== q.answer);

    incorrectIndices.forEach((idx, i) => {
        if (i === incorrectIndices.length - 1) {
            results[idx] = remaining;
        } else {
            let val = Math.floor(Math.random() * (remaining / 2));
            results[idx] = val;
            remaining -= val;
        }
    });

    const audienceMessage = results.map((val, idx) => `
        <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <span style="width: 25px; font-weight: bold;">${String.fromCharCode(65 + idx)}:</span>
            <div style="flex: 1; background: rgba(255,255,255,0.1); height: 15px; border-radius: 10px; margin: 0 10px; overflow: hidden;">
                <div style="width: ${val}%; background: var(--primary-gold); height: 100%;"></div>
            </div>
            <span style="width: 40px; font-size: 0.9rem;">${val}%</span>
        </div>
    `).join('');

    showLifelineModal("👥 Votación del Público", audienceMessage);

    document.getElementById('lifeline-audience').disabled = true;
    usedLifelines.audience = true;
}

initGame();
