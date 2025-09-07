// DOM Elements
const currentOperandText = document.getElementById('current-operand');
const previousOperandText = document.getElementById('previous-operand');
const themeButtons = document.querySelectorAll('.theme-switcher button');
const body = document.body;
const colorPicker = document.getElementById('color-picker');
const colorLoopToggle = document.getElementById('color-loop-toggle');
const historyModal = document.getElementById('history-modal');
const themeModal = document.getElementById('theme-modal');
const toolsModal = document.getElementById('tools-modal');
const historyList = document.getElementById('history-list');

// State Variables
let currentOperand = '0';
let previousOperand = '';
let operation = undefined;
let history = [];
let colorLoopInterval = null;
let isToolsMode = false;
let waitingForNewOperation = false;
let lastExpression = '';

// Cache operator buttons for mode switching
const modeToggleBtn = document.getElementById('mode-toggle-btn');
const opBtn1 = document.getElementById('op-btn-1');
const opBtn2 = document.getElementById('op-btn-2');
const opBtn3 = document.getElementById('op-btn-3');
const opBtn4 = document.getElementById('op-btn-4');
const opBtn5 = document.getElementById('op-btn-5');

// --- Core Calculator Logic ---
const formatNumber = (number) => {
    const stringNumber = number.toString();
    if (stringNumber === '') return '';

    let workingString = stringNumber;
    if (stringNumber.includes('.')) {
        const parts = stringNumber.split('.');
        const decimalDigits = parts[1] || '';
        if (decimalDigits.length > 6) {
            // Round to 6 decimals for display, then trim trailing zeros
            const rounded = Number(stringNumber).toFixed(6).replace(/\.0+$/, '').replace(/(\.[0-9]*?)0+$/, '$1');
            workingString = rounded;
        }
    }

    const [intPart, decPart] = workingString.split('.');
    const integerDigits = parseFloat(intPart);
    let integerDisplay;
    if (isNaN(integerDigits)) {
        integerDisplay = '';
    } else {
        integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
    }
    if (decPart != null && decPart !== '') {
        return `${integerDisplay}.${decPart}`;
    } else {
        return integerDisplay;
    }
};

const updateDisplay = () => {
    if (waitingForNewOperation && lastExpression) {
        // After calculation, show "prev = expression" and "curr = result"
        previousOperandText.innerText = `${lastExpression}`;
        currentOperandText.innerText = `${formatNumber(currentOperand)}`;
    } else {
        // Normal display during input
        currentOperandText.innerText = formatNumber(currentOperand);
        if (operation != null) {
            previousOperandText.innerText = `${formatNumber(previousOperand)} ${operation}`;
        } else {
            previousOperandText.innerText = '';
        }
    }
};

const appendNumber = (number) => {
    if (number === '.' && currentOperand.includes('.')) return;
    if (currentOperand === '0' && number !== '.') {
        currentOperand = number.toString();
    } else {
        if (currentOperand.length >= 15) return;
        currentOperand = currentOperand.toString() + number.toString();
    }
    // If user starts entering a new number after calculation, clear the previous state
    if (waitingForNewOperation) {
        previousOperand = '';
        operation = undefined;
        waitingForNewOperation = false;
        lastExpression = '';
    }
    updateDisplay();
};

const appendOperator = (op) => {
    if (currentOperand === '' && previousOperand === '') return;
    if (currentOperand === '' && previousOperand !== '') {
        operation = op;
        updateDisplay();
        return;
    }
    if (previousOperand !== '' && !waitingForNewOperation) {
        calculate();
    }
    operation = op;
    previousOperand = currentOperand;
    currentOperand = '';
    waitingForNewOperation = false;
    lastExpression = '';
    updateDisplay();
};

const clearDisplay = () => {
    currentOperand = '0';
    previousOperand = '';
    operation = undefined;
    waitingForNewOperation = false;
    lastExpression = '';
    updateDisplay();
};

const toggleSign = () => {
    if (currentOperand === '' || currentOperand === '0') return;
    currentOperand = (parseFloat(currentOperand) * -1).toString();
    updateDisplay();
};

const deleteLast = () => {
    currentOperand = currentOperand.toString().slice(0, -1);
    if (currentOperand === '') {
        currentOperand = '0';
    }
    updateDisplay();
};

const showError = (message) => {
    previousOperandText.innerText = message;
    currentOperandText.innerText = '';
    currentOperand = '0';
    previousOperand = '';
    operation = undefined;
    setTimeout(() => updateDisplay(), 1500);
};

const calculate = () => {
    let result;
    const prev = parseFloat(previousOperand);
    const current = parseFloat(currentOperand);
    if (isNaN(prev) || isNaN(current)) return;
    let expression;
    switch (operation) {
        case '+':
            expression = `${formatNumber(prev)} + ${formatNumber(current)}`;
            result = prev + current;
            break;
        case '-':
            expression = `${formatNumber(prev)} - ${formatNumber(current)}`;
            result = prev - current;
            break;
        case '*':
            expression = `${formatNumber(prev)} × ${formatNumber(current)}`;
            result = prev * current;
            break;
        case '/':
            if (current === 0) { showError("Cannot divide by zero!"); return; }
            expression = `${formatNumber(prev)} ÷ ${formatNumber(current)}`;
            result = prev / current;
            break;
        case '%':
            expression = `${formatNumber(prev)} % ${formatNumber(current)}`;
            result = prev % current;
            break;
        case '^':
            expression = `${formatNumber(prev)} ^ ${formatNumber(current)}`;
            result = Math.pow(prev, current);
            break;
        case 'mod':
            expression = `${formatNumber(prev)} mod ${formatNumber(current)}`;
            result = prev % current;
            break;
        default:
            return;
    }
    result = parseFloat(result.toPrecision(12));
    addHistory(expression, result);
    currentOperand = result.toString();
    lastExpression = expression;
    // Keep previous operand and operation visible to show what calculation was performed
    // operation and previousOperand are not cleared here
    waitingForNewOperation = true;
    updateDisplay();
};

// --- Tools Logic ---
const applyUnaryResult = (expressionLabel, computeFn) => {
    const value = parseFloat(currentOperand);
    if (isNaN(value)) return;
    const result = computeFn(value);
    if (!isFinite(result)) { showError('Invalid operation'); return; }
    const expression = expressionLabel.replace('{x}', formatNumber(value));
    addHistory(expression, result);
    currentOperand = result.toString();
    lastExpression = expression;
    operation = undefined;
    previousOperand = '';
    waitingForNewOperation = true;
    updateDisplay();
};

// Not used anymore: binary prompts replaced by operator-like flow
const applyBinaryPrompt = null;

const applySquare = () => applyUnaryResult('{x}²', (x) => x * x);
const applySqrt = () => applyUnaryResult('√{x}', (x) => x < 0 ? NaN : Math.sqrt(x));
const applyPercent = () => applyUnaryResult('{x}% of 1', (x) => x / 100);
const applyPower = () => {
    if (currentOperand === '' && previousOperand === '') return;
    if (previousOperand !== '' && currentOperand === '') { operation = '^'; updateDisplay(); return; }
    operation = '^';
    previousOperand = currentOperand;
    currentOperand = '';
    updateDisplay();
};
const applyFactorial = () => {
    const value = parseFloat(currentOperand);
    if (isNaN(value) || value < 0 || !Number.isInteger(value)) {
        showError('Factorial requires non-negative integer');
        return;
    }
    let result = 1;
    for (let i = 2; i <= value; i++) {
        result *= i;
    }
    const expression = `${formatNumber(value)}!`;
    addHistory(expression, result);
    currentOperand = result.toString();
    lastExpression = expression;
    operation = undefined;
    previousOperand = '';
    waitingForNewOperation = true;
    updateDisplay();
};

const applyMod = () => {
    if (currentOperand === '' && previousOperand === '') return;
    if (previousOperand !== '' && currentOperand === '') { operation = 'mod'; updateDisplay(); return; }
    operation = 'mod';
    previousOperand = currentOperand;
    currentOperand = '';
    updateDisplay();
};
// perimeterRectangle removed per request

// --- Mode Switch: Operators <-> Tools ---
const updateOperatorButtons = () => {
    if (isToolsMode) {
        // Tools mode
        if (opBtn1) { opBtn1.textContent = 'x²'; opBtn1.onclick = () => applySquare(); }
        if (opBtn2) { opBtn2.textContent = '√x'; opBtn2.onclick = () => applySqrt(); }
        if (opBtn3) { opBtn3.textContent = 'xʸ'; opBtn3.onclick = () => applyPower(); }
        if (opBtn4) { opBtn4.textContent = 'x!'; opBtn4.onclick = () => applyFactorial(); }
        if (opBtn5) { opBtn5.textContent = 'Mod'; opBtn5.onclick = () => applyMod(); }
        if (modeToggleBtn) { modeToggleBtn.textContent = 'Ops'; modeToggleBtn.title = 'Switch to Operators'; }
    } else {
        // Operators mode
        if (opBtn1) { opBtn1.textContent = '%'; opBtn1.onclick = () => appendOperator('%'); }
        if (opBtn2) { opBtn2.textContent = '÷'; opBtn2.onclick = () => appendOperator('/'); }
        if (opBtn3) { opBtn3.textContent = '×'; opBtn3.onclick = () => appendOperator('*'); }
        if (opBtn4) { opBtn4.textContent = '−'; opBtn4.onclick = () => appendOperator('-'); }
        if (opBtn5) { opBtn5.textContent = '+'; opBtn5.onclick = () => appendOperator('+'); }
        if (modeToggleBtn) { modeToggleBtn.textContent = 'Tools'; modeToggleBtn.title = 'Switch to Tools'; }
    }
};

const toggleMode = () => {
    isToolsMode = !isToolsMode;
    updateOperatorButtons();
};

// --- History Logic ---
const saveHistory = () => {
    try {
        localStorage.setItem('calcHistory', JSON.stringify(history));
    } catch (e) {
        console.error("Could not save history to localStorage.", e);
    }
};

const loadHistory = () => {
    try {
        const savedHistory = localStorage.getItem('calcHistory');
        if (savedHistory) {
            history = JSON.parse(savedHistory);
        }
    } catch (e) {
        console.error("Could not load history from localStorage.", e);
    }
};

const addHistory = (expression, result) => {
    history.unshift({ expression, result: formatNumber(result), rawResult: result });
    if (history.length > 50) history.pop();
    saveHistory();
};

const useHistoryItem = (value) => {
    currentOperand = value.toString();
    previousOperand = '';
    operation = undefined;
    updateDisplay();
    toggleHistoryModal();
};

const renderHistory = () => {
    historyList.innerHTML = '';
    if (history.length === 0) {
        historyList.innerHTML = '<li>No calculations yet!</li>';
    } else {
        history.forEach(item => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="expr">${item.expression} =</span><span class="res">${item.result}</span>`;
            li.addEventListener('click', () => useHistoryItem(item.rawResult));
            historyList.appendChild(li);
        });
    }
};

const toggleHistoryModal = () => {
    historyModal.classList.toggle('visible');
    if (historyModal.classList.contains('visible')) {
        renderHistory();
    }
};

const clearHistory = () => {
    const confirmed = confirm('Clear all history? This action cannot be undone.');
    if (!confirmed) return;
    history = [];
    saveHistory();
    renderHistory();
};

// --- Theme Logic ---
const toggleThemeModal = () => themeModal.classList.toggle('visible');
const toggleToolsModal = () => toolsModal && toolsModal.classList.toggle('visible');

const setTheme = (theme) => {
    body.className = '';
    if (theme !== 'light') {
        body.classList.add(`${theme}-mode`);
    }
    themeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === theme);
    });
    if (theme === 'custom') {
        toggleThemeModal();
    }
    // Preserve vivid operator color if color loop is active
    if (colorLoopToggle && colorLoopToggle.checked) {
        const currentColor = getComputedStyle(document.body).getPropertyValue('--operator-bg').trim() || colorPicker.value;
        setCustomColor(currentColor);
    }
};

const setCustomColor = (color) => {
    document.body.style.setProperty('--operator-bg', color);
};

const startColorLoop = () => {
    if (colorLoopInterval) return;
    let hue = 0;
    colorLoopInterval = setInterval(() => {
        hue = (hue + 1) % 360;
        const color = `hsl(${hue}, 90%, 55%)`;
        setCustomColor(color);
    }, 50);
};

const stopColorLoop = () => {
    clearInterval(colorLoopInterval);
    colorLoopInterval = null;
    setCustomColor(colorPicker.value);
};

themeButtons.forEach(button => button.addEventListener('click', () => setTheme(button.dataset.theme)));
colorPicker.addEventListener('input', (e) => setCustomColor(e.target.value));
colorLoopToggle.addEventListener('change', (e) => e.target.checked ? startColorLoop() : stopColorLoop());

// --- Keyboard Support ---
const pressButton = (key) => {
    const button = document.querySelector(`button[data-key='${key}']`);
    if (button) {
        button.classList.add('active-key');
        setTimeout(() => button.classList.remove('active-key'), 100);
    }
};

document.addEventListener('keydown', (e) => {
    pressButton(e.key.toLowerCase());
    if (e.key >= '0' && e.key <= '9') appendNumber(e.key);
    if (e.key === '.') appendNumber('.');
    if (['+', '-', '*', '/', '%'].includes(e.key)) appendOperator(e.key);
    if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault(); // Prevent form submission if calculator is in a form
        calculate();
    }
    if (e.key === 'Backspace') deleteLast();
    if (e.key.toLowerCase() === 'c' || e.key === 'Escape') clearDisplay();
});

// Initialize
loadHistory();
setTheme('light');
updateOperatorButtons();
