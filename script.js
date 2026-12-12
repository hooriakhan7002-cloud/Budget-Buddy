// BUDGET BUDDY - Shared data for all five pages

const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
];

const STORAGE_KEY = "budgetBuddySharedData";
const THEME_KEY = "budgetBuddyTheme";

// LIGHT AND DARK THEME

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);

    document.querySelectorAll(".theme-toggle").forEach(button => {
        button.textContent = theme === "dark" ? "☀️" : "🌙";

        button.setAttribute(
            "aria-label",
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        );

        button.setAttribute(
            "title",
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        );
    });
}

function toggleTheme() {
    const currentTheme =
        document.documentElement.getAttribute("data-theme") || "light";

    applyTheme(currentTheme === "light" ? "dark" : "light");
}

function initializeTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";

    applyTheme(savedTheme);

    document.querySelectorAll(".theme-toggle").forEach(button => {
        button.addEventListener("click", toggleTheme);
    });
}

initializeTheme();

// MONTHLY DATA

const blankMonth = () => ({
    got: 0,
    saved: 0,
    spent: 0,
    emg: 0,
    records: []
});

function createData() {
    const monthlyData = {};

    months.forEach(m => monthlyData[m] = blankMonth());

    return {
        spendingLeft: 0,
        savings: 0,
        totalSpent: 0,
        monthlyData
    };
}

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (saved && saved.monthlyData) {
            return saved;
        }
    } catch (error) {}

    // Import data from the original version if it exists in this browser.

    const old = createData();

    try {
        const oldMonthly = JSON.parse(
            localStorage.getItem("budgetBuddyData")
        );

        if (oldMonthly && typeof oldMonthly === "object") {
            old.monthlyData = oldMonthly;
        }
    } catch (error) {}

    return old;
}

let appData = loadData();

let spendingLeft = Number(appData.spendingLeft) || 0;
let savings = Number(appData.savings) || 0;
let totalSpent = Number(appData.totalSpent) || 0;
let monthlyData = appData.monthlyData;

months.forEach(m => {
    if (!monthlyData[m]) {
        monthlyData[m] = blankMonth();
    }
});

// SAVE DATA

function persist() {
    appData = {
        spendingLeft,
        savings,
        totalSpent,
        monthlyData
    };

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(appData)
    );
}

function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("en-PK");
}

function setText(id, text) {
    document.querySelectorAll("#" + id).forEach(el => {
        el.textContent = text;
    });
}

// DISPLAY TOTALS

function showTotals() {
    setText("left", "Rs. " + formatMoney(spendingLeft));
    setText("savings", "Rs. " + formatMoney(savings));
    setText("spentTotal", "Rs. " + formatMoney(totalSpent));

    setText(
        "summary",
        "You spent Rs. " + formatMoney(totalSpent) +
        ", Rs. " + formatMoney(spendingLeft) +
        " is left to spend and Rs. " +
        formatMoney(savings) + " is saved aside."
    );

    setText(
        "recordGot",
        "Rs. " + formatMoney(
            months.reduce(
                (sum, m) => sum + monthlyData[m].got,
                0
            )
        )
    );
}

function addToMonth(type, month, amount) {
    monthlyData[month][type] += amount;
}

function addRecord(month, text) {
    monthlyData[month].records.push(text);
    displayMonthlyRecords();
}

// DISPLAY MONTHLY RECORDS

function displayMonthlyRecords() {
    const container = document.getElementById("monthlyRecords");

    if (!container) return;

    container.innerHTML = "";

    months.forEach(month => {
        const data = monthlyData[month];

        const details = document.createElement("details");
        const summary = document.createElement("summary");
        const info = document.createElement("p");
        const list = document.createElement("ul");

        summary.textContent = month;

        info.textContent =
            "Got: Rs. " + formatMoney(data.got) +
            " | Saved: Rs. " + formatMoney(data.saved) +
            " | Spent: Rs. " + formatMoney(data.spent) +
            " | Emergency: Rs. " + formatMoney(data.emg);

        data.records.forEach(record => {
            const li = document.createElement("li");
            li.textContent = record;
            list.appendChild(li);
        });

        if (!data.records.length) {
            const li = document.createElement("li");
            li.textContent = "No records yet.";
            list.appendChild(li);
        }

        details.append(summary, info, list);
        container.appendChild(details);
    });
}

// ADD POCKET MONEY

function addPocketMoney(event) {
    event.preventDefault();

    const month = document.getElementById("month").value;
    const amount = Number(document.getElementById("pocket").value);
    const save = Number(document.getElementById("saveAmt").value);
    const msg = document.getElementById("pocketMsg");

    if (
        !Number.isFinite(amount) ||
        !Number.isFinite(save) ||
        amount <= 0 ||
        save < 0 ||
        save > amount
    ) {
        msg.textContent =
            "⚠️ Enter valid pocket money and savings between 0 and your pocket money!";

        return;
    }

    spendingLeft += amount - save;
    savings += save;

    addToMonth("got", month, amount);
    addToMonth("saved", month, save);

    addRecord(
        month,
        "💰 Pocket money Rs. " + formatMoney(amount) +
        " (Saved Rs. " + formatMoney(save) +
        ", To spend Rs. " + formatMoney(amount - save) + ")"
    );

    msg.textContent =
        "✅ Added Rs. " + formatMoney(amount) + " to " + month + "!";

    document.getElementById("pocketForm").reset();

    selectCurrentMonth();
    finishUpdate();
}

// ADD EXPENSE

function addExpense(event) {
    event.preventDefault();

    const month = document.getElementById("month").value;
    const item = document.getElementById("item").value.trim();
    const category = document.getElementById("category").value;
    const price = Number(document.getElementById("price").value);
    const msg = document.getElementById("expenseMsg");

    if (!item || !Number.isFinite(price) || price <= 0) {
        msg.textContent =
            "⚠️ Enter what you bought and its valid price!";

        return;
    }

    if (price > spendingLeft) {
        msg.textContent =
            "⚠️ Not enough spending money! Add pocket money before recording this expense.";

        return;
    }

    spendingLeft -= price;
    totalSpent += price;

    addToMonth("spent", month, price);

    addRecord(
        month,
        "🛒 " + item + " (" + category + "): Rs. " + formatMoney(price)
    );

    msg.textContent =
        "✅ Saved your expense in " + month + "!";

    document.getElementById("expenseForm").reset();

    selectCurrentMonth();
    finishUpdate();
}

// EMERGENCY SAVINGS WITHDRAWAL

function useEmergency(event) {
    event.preventDefault();

    const month = document.getElementById("month").value;
    const reason = document.getElementById("reason").value.trim();
    const amount = Number(document.getElementById("emgAmt").value);
    const msg = document.getElementById("emgMsg");

    if (!reason || !Number.isFinite(amount) || amount <= 0) {
        msg.textContent =
            "⚠️ Enter the emergency and a valid amount!";

        return;
    }

    if (amount > savings) {
        msg.textContent =
            "⚠️ You only have Rs. " + formatMoney(savings) + " in savings!";

        return;
    }

    savings -= amount;

    addToMonth("emg", month, amount);

    addRecord(
        month,
        "🚨 EMERGENCY - " + reason +
        ": Rs. " + formatMoney(amount) + " from savings"
    );

    msg.textContent =
        "✅ Rs. " + formatMoney(amount) + " taken from savings.";

    document.getElementById("emergencyForm").reset();

    selectCurrentMonth();
    finishUpdate();
}

// UPDATE EVERYTHING

function finishUpdate() {
    persist();
    showTotals();
    displayMonthlyRecords();
    displayRecent();
}

function selectCurrentMonth() {
    const el = document.getElementById("month");

    if (el) {
        el.selectedIndex = new Date().getMonth();
    }
}

// RECENT ACTIVITY

function displayRecent() {
    const home = document.getElementById("homeRecent");
    const expenses = document.getElementById("expenseRecent");

    const all = [];

    months.forEach(m => {
        monthlyData[m].records.forEach((r, i) => {
            all.push({
                month: m,
                text: r,
                index: i
            });
        });
    });

    const latest = all.slice(-5).reverse();

    [home, expenses].forEach((container, which) => {
        if (!container) return;

        container.innerHTML = "";

        const items = which === 1
            ? latest.filter(x => x.text.startsWith("🛒"))
            : latest;

        if (!items.length) {
            container.innerHTML =
                '<p class="muted">No activity yet. Add your first transaction! 🌷</p>';

            return;
        }

        items.forEach(x => {
            const p = document.createElement("p");

            p.className = "activity-item";
            p.textContent = x.month + " · " + x.text;

            container.appendChild(p);
        });
    });
}

// CLEAR MESSAGES

function clearMessages() {
    document.querySelectorAll(".msg").forEach(msg => {
        msg.textContent = "";
    });
}

// RESET BUDGET

function resetBudget() {
    const confirmReset = confirm(
        "Are you sure you want to reset your budget? " +
        "All pocket money, expenses, savings and monthly records will be deleted."
    );

    if (confirmReset) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem("budgetBuddyData");

        alert("Your budget has been reset. You can now start from zero!");

        location.reload();
    }
}

// FORM EVENT LISTENERS

document.getElementById("pocketForm")
    ?.addEventListener("submit", addPocketMoney);

document.getElementById("expenseForm")
    ?.addEventListener("submit", addExpense);

document.getElementById("emergencyForm")
    ?.addEventListener("submit", useEmergency);

// RESET BUTTON EVENT LISTENER

document.getElementById("reset-budget")
    ?.addEventListener("click", resetBudget);

// INITIALIZE PAGE

selectCurrentMonth();
showTotals();
displayMonthlyRecords();
displayRecent();
