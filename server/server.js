const express = require('express');
const path = require('path');
const session = require('express-session');


const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'change-this-to-a-long-random-string',
    resave: false,
    saveUninitialized: true,
    cookie: { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
}));

const DEFAULT_GAME = () => ({
    playerScore: 0, computerScore: 0, targetScore: 5,
    gameOver: false,
});

let game = {
    playerScore: 0,
    computerScore: 0,
    targetScore: 5,
    gameOver: false
};

const options = ["Rock", "Paper", "Scissors"];

function getComputerChoice() {
    return options[Math.floor(Math.random() * 3)];
}

function getWinner(playerChoice, computerChoice) {
    if (playerChoice === computerChoice) {
        return "tie";
    }
    if ((playerChoice === "Rock" && computerChoice === "Scissors") ||
        (playerChoice === "Paper" && computerChoice === "Rock") ||
        (playerChoice === "Scissors" && computerChoice === "Paper")
    ) {
        return "win";
    }
    return "lose";
}

app.get('/api/state', (req, res) => {
    req.session.game ??= DEFAULT_GAME();
    req.json(req.session.game);
});

app.post('/api/play', (req, res) => {
    req.session.game ??= DEFAULT_GAME();
    const game = req.session.game;
    if (game.gameOver) {
        return res.status(409).json({ error: 'Game Over. Reset to play again.' });
    }
    const { choice } = req.body || {};

    if (!options.includes(choice)) {
        return res.status(400).json({ error: 'Invalid choice' });
    }

    const computer = getComputerChoice();
    const result = getWinner(choice, computer);

    if (result === 'win') game.playerScore++;
    else if (result === 'lose') game.computerScore++;

    if (game.playerScore >= game.targetScore) game.gameOver = true;
    else if (game.computerScore >= game.targetScore) game.gameOver = true;

    res.json({
        player: choice, computer, result,
        state: game
    });
});

app.post('/api/reset', (req, res) => {
    req.session.game ??= DEFAULT_GAME();
    req.session.game = {
        ...DEFAULT_GAME(),
        targetScore: req.session.game.targetScore
    };
    res.json(game);
});

app.post('/api/mode', (req, res) => {
    req.session.game ??= DEFAULT_GAME();
    const { targetScore } = req.body || {};
    if (![3, 5].includes(targetScore)) {
        return req.status(400).json({
            error: 'Invalid target'
        });
    }
    req.session.game = {
        playerScore: 0,
        computerScore: 0,
        targetScore, gameOver: false
    };
    res.json(req.session.game);
});

app.get('/api/health', (req, res) => res.json({ ok: true }));


app.use((err, req, res, next) => {
    console.error(err);
    req.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
    console.log(`RPS server running at http://localhost:${PORT}`);
});

