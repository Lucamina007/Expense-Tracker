// Expense Tracker Application
// All data is stored in localStorage

const expenseForm = document.getElementById('expenseForm');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const categoryInput = document.getElementById('category');
const descriptionInput = document.getElementById('description');
const paymentMethodInput = document.getElementById('paymentMethod');

const bankForm = document.getElementById('bankForm');
const bankAmountInput = document.getElementById('bankAmount');
const depositDateInput = document.getElementById('depositDate');

const filterCategorySelect = document.getElementById('filterCategory');
const filterStartDateInput = document.getElementById('filterStartDate');
const filterEndDateInput = document.getElementById('filterEndDate');
const applyFilterBtn = document.getElementById('applyFilterBtn');
const resetFilterBtn = document.getElementById('resetFilterBtn');
const paymentFilterSelect = document.getElementById('paymentFilter');

const expensesList = document.getElementById('expensesList');
const totalAmountDisplay = document.getElementById('totalAmount');
const bankBalanceDisplay = document.getElementById('bankBalance');
const accountBalanceDisplay = document.getElementById('accountBalance');
const cardSpendingDisplay = document.getElementById('cardSpending');
const cashSpendingDisplay = document.getElementById('cashSpending');
const expenseCountDisplay = document.getElementById('expenseCount');
const categoryStatsDisplay = document.getElementById('categoryStats');
const deleteAllBtn = document.getElementById('deleteAllBtn');

const depositsList = document.getElementById('depositsList');
const depositCountDisplay = document.getElementById('depositCount');
const clearDepositsBtn = document.getElementById('clearDepositsBtn');

let expenses = [];
let bankAccount = { balance: 0 };
let deposits = [];
let filteredExpenses = [];
let currentPaymentFilter = '';

// Initialize
function init() {
    loadExpenses();
    loadBankAccount();
    loadDeposits();
    setTodayDate();
    setTodayDepositDate();
    displayExpenses(expenses);
    displayDeposits();
    updateStats();
    updateBankDisplay();
    attachEventListeners();
}

// Set today's date as default for expenses
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
}

// Set today's date as default for deposits
function setTodayDepositDate() {
    const today = new Date().toISOString().split('T')[0];
    depositDateInput.value = today;
}

// Load expenses from localStorage
function loadExpenses() {
    const stored = localStorage.getItem('expenses');
    expenses = stored ? JSON.parse(stored) : [];
    filteredExpenses = [...expenses];
}

// Load bank account from localStorage
function loadBankAccount() {
    const stored = localStorage.getItem('bankAccount');
    bankAccount = stored ? JSON.parse(stored) : { balance: 0 };
}

// Save expenses to localStorage
function saveExpenses() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
}

// Save bank account to localStorage
function saveBankAccount() {
    localStorage.setItem('bankAccount', JSON.stringify(bankAccount));
}

// Load deposits from localStorage
function loadDeposits() {
    const stored = localStorage.getItem('deposits');
    deposits = stored ? JSON.parse(stored) : [];
}

// Save deposits to localStorage
function saveDeposits() {
    localStorage.setItem('deposits', JSON.stringify(deposits));
}

// Attach event listeners
function attachEventListeners() {
    expenseForm.addEventListener('submit', addExpense);
    bankForm.addEventListener('submit', addBankMoney);
    applyFilterBtn.addEventListener('click', applyFilters);
    resetFilterBtn.addEventListener('click', resetFilters);
    deleteAllBtn.addEventListener('click', deleteAllExpenses);
    paymentFilterSelect.addEventListener('change', applyPaymentFilter);
    clearDepositsBtn.addEventListener('click', clearAllDeposits);
}

// Add new expense
function addExpense(e) {
    e.preventDefault();

    const amount = parseFloat(amountInput.value);
    const date = dateInput.value;
    const category = categoryInput.value;
    const description = descriptionInput.value;
    const paymentMethod = paymentMethodInput.value;

    if (!amount || !date || !category || !paymentMethod) {
        alert('Please fill in all required fields');
        return;
    }

    // Check if card payment and sufficient balance
    if (paymentMethod === 'Card' && bankAccount.balance < amount) {
        alert(`Insufficient balance. Your balance: $${bankAccount.balance.toFixed(2)}, Required: $${amount.toFixed(2)}`);
        return;
    }

    const expense = {
        id: Date.now(),
        amount,
        date,
        category,
        description,
        paymentMethod
    };

    expenses.push(expense);
    
    // Deduct from bank account if card payment
    if (paymentMethod === 'Card') {
        bankAccount.balance -= amount;
        saveBankAccount();
    }

    filteredExpenses = [...expenses];
    saveExpenses();

    // Reset form
    expenseForm.reset();
    setTodayDate();

    displayExpenses(filteredExpenses);
    updateStats();
    updateBankDisplay();

    // Show success message
    showNotification(`Expense added successfully! (${paymentMethod})`);
}

// Display expenses
function displayExpenses(expensesToDisplay) {
    if (expensesToDisplay.length === 0) {
        expensesList.innerHTML = '<p class="no-expenses">No expenses found. Add one to get started!</p>';
        expenseCountDisplay.textContent = 'Total expenses: 0';
        return;
    }

    // Sort by date (newest first)
    const sorted = [...expensesToDisplay].sort((a, b) => new Date(b.date) - new Date(a.date));

    expensesList.innerHTML = sorted.map(expense => {
        const paymentClass = expense.paymentMethod === 'Card' ? 'card' : 'cash';
        const paymentEmoji = expense.paymentMethod === 'Card' ? '💳' : '💵';
        
        return `
        <div class="expense-item">
            <div class="expense-details">
                <div class="expense-header">
                    <span class="expense-category">${expense.category}</span>
                    <span class="expense-payment-method ${paymentClass}">${paymentEmoji} ${expense.paymentMethod}</span>
                    <span class="expense-date">${formatDate(expense.date)}</span>
                </div>
                <p class="expense-description">${expense.description || 'No description'}</p>
            </div>
            <span class="expense-amount">$${expense.amount.toFixed(2)}</span>
            <button class="btn-delete" onclick="deleteExpense(${expense.id})">Delete</button>
        </div>
    `;
    }).join('');

    expenseCountDisplay.textContent = `Total expenses: ${expensesToDisplay.length}`;
}

// Delete single expense
function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        const expense = expenses.find(e => e.id === id);
        
        // Refund to bank account if card payment
        if (expense && expense.paymentMethod === 'Card') {
            bankAccount.balance += expense.amount;
            saveBankAccount();
        }

        expenses = expenses.filter(expense => expense.id !== id);
        filteredExpenses = filteredExpenses.filter(expense => expense.id !== id);
        saveExpenses();
        displayExpenses(filteredExpenses);
        updateStats();
        updateBankDisplay();
        showNotification('Expense deleted and refunded!');
    }
}

// Delete all expenses
function deleteAllExpenses() {
    if (confirm('Are you sure you want to delete ALL expenses? This cannot be undone.')) {
        // Refund all card payments
        expenses.forEach(expense => {
            if (expense.paymentMethod === 'Card') {
                bankAccount.balance += expense.amount;
            }
        });

        expenses = [];
        filteredExpenses = [];
        saveExpenses();
        saveBankAccount();
        displayExpenses(filteredExpenses);
        updateStats();
        updateBankDisplay();
        showNotification('All expenses deleted and refunded!');
    }
}

// Apply filters
function applyFilters() {
    const selectedCategory = filterCategorySelect.value;
    const startDate = filterStartDateInput.value;
    const endDate = filterEndDateInput.value;

    filteredExpenses = expenses.filter(expense => {
        // Filter by category
        if (selectedCategory && expense.category !== selectedCategory) {
            return false;
        }

        // Filter by payment method
        if (currentPaymentFilter && expense.paymentMethod !== currentPaymentFilter) {
            return false;
        }

        // Filter by date range
        if (startDate && expense.date < startDate) {
            return false;
        }

        if (endDate && expense.date > endDate) {
            return false;
        }

        return true;
    });

    displayExpenses(filteredExpenses);
    updateStats();

    if (filteredExpenses.length === 0) {
        showNotification('No expenses match your filters');
    }
}

// Reset filters
function resetFilters() {
    filterCategorySelect.value = '';
    filterStartDateInput.value = '';
    filterEndDateInput.value = '';
    paymentFilterSelect.value = '';
    currentPaymentFilter = '';
    filteredExpenses = [...expenses];
    displayExpenses(filteredExpenses);
    updateStats();
    showNotification('Filters reset!');
}

// Apply payment method filter
function applyPaymentFilter() {
    currentPaymentFilter = paymentFilterSelect.value;
    applyFilters();
}

// Update statistics
function updateStats() {
    const displayExpenses = filteredExpenses.length > 0 ? filteredExpenses : expenses;

    // Calculate total
    const total = displayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    totalAmountDisplay.textContent = `$${total.toFixed(2)}`;

    // Calculate by category
    const categoryTotals = {};
    displayExpenses.forEach(expense => {
        if (!categoryTotals[expense.category]) {
            categoryTotals[expense.category] = 0;
        }
        categoryTotals[expense.category] += expense.amount;
    });

    // Display category stats
    const statsHTML = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])
        .map(([category, total]) => `
            <div class="stat-card">
                <h4>${category}</h4>
                <div class="amount">$${total.toFixed(2)}</div>
            </div>
        `)
        .join('');

    categoryStatsDisplay.innerHTML = statsHTML || '<p style="grid-column: 1/-1; text-align: center; color: #999;">No data to display</p>';

    // Calculate card and cash totals
    const cardTotal = displayExpenses
        .filter(e => e.paymentMethod === 'Card')
        .reduce((sum, e) => sum + e.amount, 0);
    
    const cashTotal = displayExpenses
        .filter(e => e.paymentMethod === 'Cash')
        .reduce((sum, e) => sum + e.amount, 0);

    cardSpendingDisplay.textContent = `$${cardTotal.toFixed(2)}`;
    cashSpendingDisplay.textContent = `$${cashTotal.toFixed(2)}`;
}

// Add money to bank account
function addBankMoney(e) {
    e.preventDefault();

    const amount = parseFloat(bankAmountInput.value);
    const date = depositDateInput.value;

    if (!amount || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }

    if (!date) {
        alert('Please select a date');
        return;
    }

    // Create deposit record
    const deposit = {
        id: Date.now(),
        amount,
        date
    };

    deposits.push(deposit);
    bankAccount.balance += amount;
    
    saveDeposits();
    saveBankAccount();

    // Reset form
    bankForm.reset();
    setTodayDepositDate();

    displayDeposits();
    updateBankDisplay();
    showNotification(`$${amount.toFixed(2)} deposited on ${formatDate(date)}!`);
}

// Display deposits history
function displayDeposits() {
    if (deposits.length === 0) {
        depositsList.innerHTML = '<p class="no-deposits">No deposits yet. Add money to get started!</p>';
        depositCountDisplay.textContent = 'Total deposits: 0';
        return;
    }

    // Sort by date (newest first)
    const sorted = [...deposits].sort((a, b) => new Date(b.date) - new Date(a.date));

    depositsList.innerHTML = sorted.map(deposit => `
        <div class="deposit-item">
            <div class="deposit-details">
                <div class="deposit-date">📅 ${formatDate(deposit.date)}</div>
            </div>
            <span class="deposit-amount">+$${deposit.amount.toFixed(2)}</span>
            <button class="btn-delete-deposit" onclick="deleteDeposit(${deposit.id})">Delete</button>
        </div>
    `).join('');

    depositCountDisplay.textContent = `Total deposits: ${deposits.length}`;
}

// Delete single deposit
function deleteDeposit(id) {
    if (confirm('Are you sure you want to delete this deposit?')) {
        const deposit = deposits.find(d => d.id === id);
        
        if (deposit) {
            // Deduct from bank account
            bankAccount.balance -= deposit.amount;
            saveBankAccount();
        }

        deposits = deposits.filter(d => d.id !== id);
        saveDeposits();
        displayDeposits();
        updateBankDisplay();
        showNotification('Deposit deleted!');
    }
}

// Clear all deposits history
function clearAllDeposits() {
    if (confirm('Are you sure you want to clear all deposit history? This cannot be undone.')) {
        // Reset balance to 0
        bankAccount.balance = 0;
        deposits = [];
        saveBankAccount();
        saveDeposits();
        displayDeposits();
        updateBankDisplay();
        showNotification('All deposits cleared!');
    }
}

// Update bank display
function updateBankDisplay() {
    accountBalanceDisplay.textContent = `$${bankAccount.balance.toFixed(2)}`;
    bankBalanceDisplay.textContent = `$${bankAccount.balance.toFixed(2)}`;
}

// Utility: Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString + 'T00:00:00').toLocaleDateString(undefined, options);
}

// Utility: Show notification
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
