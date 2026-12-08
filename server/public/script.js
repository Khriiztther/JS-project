let isRevealing = false;
let revealTimerId = null;
let clearHighlightTimer = null;

const playerScoreEl = document.getElementById("player-score");
const computerScoreEl = document.getElementById("computer-score");
const resultEl = document.getElementById("result");
const choiceButtons = document.querySelectorAll(".choice");
const resetButton = document.getElementById("reset");
const targetLabelEL = document.getElementById("target-label");
const modeButtons = document.querySelectorAll(".mode-button");



function setButtonsDisabled(disabled) {
    choiceButtons.forEach(b => b.disabled = disabled);
    modeButtons.forEach(b => b.disabled = disabled);
}


function getButtonByChoice(choice) {
    return document.querySelector(`button[data-choice="${choice}"]`);
}

function renderState(state) {
    playerScoreEl.textContent = state.playerScore;
    computerScoreEl.textContent = state.computerScore;
    targetLabelEL.textContent = state.targetScore;

    modeButtons.forEach(button => {
        const target = Number(button.dataset.target);
        button.classList.toggle("active",
            target === state.targetScore);
    });

    if (state.gameOver) {
        resultEl.textContent = state.playerScore >= state.targetScore
            ? `You won the match ${state.playerScore} to ${state.computerScore}`
            : `Computer won the match ${state.computerScore}
        to ${state.playerScore}`;
        setButtonsDisabled(true);
    } else {
        setButtonsDisabled(false);
    }
}

async function loadState() {
    try {
        const res = await fetch('/api/state');
        if (!res.ok) throw new Error(`state ${res.status}`);
        renderState(await res.json());
    } catch (err) {
        console.error(err);
        resultEl.textContent = "Could not load game state.";
    }
}


function finishRound(playerChoice, computerChoice, winner) {
    resultEl.classList.remove("reveal-pulse");

    if (winner === "win") playerScore++;
    else if (winner === "lose") computerScore++;

    playerScoreEl.textContent = playerScore;
    computerScoreEl.textContent = computerScore;

    const choicesText = `You: ${data.player} vs Computer: ${data.computer}`;
    const outcomeText = winner === 'tie' ? "It's a Tie!"
        : winner === 'win' ? "You Win!"
            : "Computer Wins!";


    resultEl.textContent = choicesText + " - " + outcomeText;

    if (winner !== "tie") {
        const playerButton = getButtonByChoice(playerChoice);
        const computerButton = getButtonByChoice(computerChoice);
        if (winner === "win") {
            playerButton.classList.add("win");
            computerButton.classList.add("lose");
        } else {
            playerButton.classList.add("lose");
            computerButton.classList.add("win");
        }
        clearTimeout(clearHighlightTimer);
        clearHighlightTimer = setTimeout(() => {
            playerButton.classList.remove("win", "lose");
            computerButton.classList.remove("win", "lose");
        }, 200);
    }
    setButtonsDisabled(false);
    saveScores();


    if (playerScore >= targetScore) {
        gameOver = true;
        resultEl.textContent = "You won the match " + targetScore +
            " to " + computerScore + "!";
    } else if (computerScore >= targetScore) {
        gameOver = true;
        resultEl.textContent = "Computer won the match " + targetScore +
            " to " + playerScore + "!";
    }
    saveScores();
    isRevealing = false;
    setButtonsDisabled(false);
}


async function playRound(playerChoice) {
    if (gameOver) return;
    if (isRevealing) return;

    isRevealing = true;
    setButtonsDisabled(true);

    resultEl.classList.add("reveal-pulse");
    resultEl.textContent = `You:  + ${choices} +  
    vs Computer: +  ${computerChoice} + !`;

    try {
        const response = await fetch('api/play', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ choice: playerChoice }),
        });

        if (req.status === 409) {
            await loadState();
            isRevealing = false;
            return;
        }

        if (!response.ok) throw new Error(`Server Error; ${response.status}`);
        const data = await response.json();

        revealTimerId = setTimeout(() => {
            finishRound(playerChoice, computerChoice);
        }, 1000);
    } catch (err) {
        console.error(err);
        resultEl.textContent = "Something went wrong. Try again.";
        isRevealing = false;
        setButtonsDisabled(false);
    }
}

choiceButtons.forEach(button => {
    button.addEventListener("click", () => {
        playRound(button.dataset.choice);
    });
});


modeButtons.forEach(button => {
    button.addEventListener("click", async () => {
        const newTarget = Number(button.dataset.target);
        const res = await fetch('/api/mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetScore: newTarget }),
        });
        if (res.ok) renderState(await res.json());
    });
});


resetButton.addEventListener("click", async () => {
    clearTimeout(revealTimerId);
    isRevealing = false;
    setButtonsDisabled(false);
    resultEl.classList.remove('reveal-pulse');
    const res = await fetch('/api/reset', {
        method: 'POST'
    });
    if (res.ok) {
        renderState(await res.json());
        resultEl.textContent = "Make your choice!";
    }
});

loadScores();
