// State Management
let state = {
    members: [], // { id, name, required, paid, tasks, isLeader, isTaskDone }
    leaderId: null,
    isActive: false
};

// Load state from localStorage
const loadState = () => {
    const saved = localStorage.getItem('talat_bukra_state');
    if (saved) {
        state = JSON.parse(saved);
        render();
    }
};

// Save state to localStorage
const saveState = () => {
    localStorage.setItem('talat_bukra_state', JSON.stringify(state));
};

// DOM Elements
const startScreen = document.getElementById('start-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const memberInput = document.getElementById('member-input');
const addMemberBtn = document.getElementById('add-member-btn');
const membersList = document.getElementById('members-list');
const startOutingBtn = document.getElementById('start-outing-btn');
const cardsContainer = document.getElementById('members-cards-container');
const leaderNameEl = document.getElementById('leader-name');
const totalCollectedEl = document.getElementById('total-collected');
const remainingCountEl = document.getElementById('remaining-count');

// Modal Elements
const taskModal = document.getElementById('task-modal');
const modalMemberName = document.getElementById('modal-member-name');
const taskTextarea = document.getElementById('task-textarea');
const saveTaskBtn = document.getElementById('save-task-btn');
const closeModalBtn = document.getElementById('close-modal-btn');

let currentEditingId = null;

// Functions
const addMember = () => {
    const name = memberInput.value.trim();
    if (!name) return;

    const member = {
        id: Date.now().toString(),
        name: name,
        required: 0,
        paid: 0,
        tasks: 'لا توجد مهام حالياً',
        isLeader: false,
        isTaskDone: false
    };

    state.members.push(member);
    memberInput.value = '';
    render();
    saveState();
};

const removeMember = (id) => {
    state.members = state.members.filter(m => m.id !== id);
    render();
    saveState();
};

const startOuting = () => {
    if (state.members.length < 2) {
        alert('أضف عضوين على الأقل لبدء الطلعة!');
        return;
    }

    // Assign random leader
    const leaderIndex = Math.floor(Math.random() * state.members.length);
    // Generate one random amount for everyone (5-35)
    const qattaAmount = Math.floor(Math.random() * (35 - 5 + 1)) + 5;

    state.members.forEach((m, idx) => {
        m.isLeader = (idx === leaderIndex);
        m.required = qattaAmount;
        m.paid = 0;
        m.tasks = m.isLeader ? 'توزيع المهام والإشراف' : 'بانتظار مهام الرئيس';
        m.isTaskDone = false;
    });

    state.leaderId = state.members[leaderIndex].id;
    state.isActive = true;
    render();
    saveState();
};

const showEndOutingModal = () => {
    document.getElementById('confirm-modal').classList.add('active');
};

const hideModal = (id) => {
    document.getElementById(id).classList.remove('active');
};

const confirmEndOuting = () => {
    state = {
        members: [],
        leaderId: null,
        isActive: false
    };
    localStorage.removeItem('talat_bukra_state');
    hideModal('confirm-modal');
    render();
};

const toggleTaskStatus = (id) => {
    const member = state.members.find(m => m.id === id);
    if (member) {
        member.isTaskDone = !member.isTaskDone;
        saveState();
        render();
    }
};

const updatePaid = (id, amount) => {
    const member = state.members.find(m => m.id === id);
    if (member) {
        member.paid = parseFloat(amount) || 0;
        saveState();

        // Update the specific card's UI for better performance and reactivity
        const card = document.querySelector(`.member-card[data-id="${id}"]`);
        if (card) {
            const remaining = member.required - member.paid;
            const remainingBadge = card.querySelector('.remaining-badge');
            const isPaid = remaining <= 0;

            remainingBadge.className = `remaining-badge ${isPaid ? 'paid' : 'pending'}`;
            remainingBadge.innerHTML = isPaid ? 'تم الدفع ✅' : `باقي: ${remaining.toFixed(0)} ريال`;
        }

        renderStats();
    }
};

const openTaskModal = (id) => {
    const member = state.members.find(m => m.id === id);
    if (member) {
        currentEditingId = id;
        modalMemberName.innerText = member.name;
        taskTextarea.value = member.tasks === 'بانتظار مهام الرئيس' || member.tasks === 'لا توجد مهام حالياً' ? '' : member.tasks;
        taskModal.classList.add('active');
    }
};

const saveTasks = () => {
    const member = state.members.find(m => m.id === currentEditingId);
    if (member) {
        member.tasks = taskTextarea.value.trim() || 'لا توجد مهام حالياً';
        taskModal.classList.remove('active');
        render();
        saveState();
    }
};

// Render Functions
const render = () => {
    // Screen management
    if (state.isActive) {
        startScreen.classList.remove('active');
        dashboardScreen.classList.add('active');
        renderDashboard();
    } else {
        startScreen.classList.add('active');
        dashboardScreen.classList.remove('active');
        renderStartScreen();
    }
};

const renderStartScreen = () => {
    membersList.innerHTML = '';
    state.members.forEach(m => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.innerHTML = `${m.name} <button onclick="removeMember('${m.id}')">✕</button>`;
        membersList.appendChild(chip);
    });

    if (state.members.length >= 2) {
        startOutingBtn.classList.remove('disabled');
    } else {
        startOutingBtn.classList.add('disabled');
    }
};

const renderDashboard = () => {
    const leader = state.members.find(m => m.isLeader);
    leaderNameEl.innerText = leader ? leader.name : '---';

    cardsContainer.innerHTML = '';
    state.members.forEach(m => {
        const remaining = m.required - m.paid;
        const isPaid = remaining <= 0;

        const card = document.createElement('div');
        card.className = `member-card glass ${m.isLeader ? 'is-leader' : ''} ${m.isTaskDone ? 'task-done' : ''}`;
        card.setAttribute('data-id', m.id);
        card.innerHTML = `
            <div class="card-top">
                <div class="member-info">
                    <h4>${m.name} ${m.isLeader ? '👑' : ''}</h4>
                    <span class="tag">${m.isLeader ? 'رئيس الطلعة' : 'عضو خوي'}</span>
                </div>
                <div class="money-badges">
                    <span class="required-badge">${m.required} ريال</span>
                    <span class="remaining-badge ${isPaid ? 'paid' : 'pending'}">
                        ${isPaid ? 'تم الدفع ✅' : `باقي: ${remaining.toFixed(0)} ريال`}
                    </span>
                </div>
            </div>
            
            <div class="task-summary" onclick="toggleTaskStatus('${m.id}')">
                <strong>المهام: ${m.isTaskDone ? '✅ تم الإنجاز' : '⏳ جاري العمل'}</strong>
                <p style="${m.isTaskDone ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${m.tasks}</p>
            </div>

            <div class="card-actions">
                <div class="edit-paid">
                    <label>دفع:</label>
                    <input type="number" value="${m.paid}" oninput="updatePaid('${m.id}', this.value)" placeholder="0">
                </div>
                <div class="action-btns">
                    <button class="task-btn" onclick="openTaskModal('${m.id}')">📝 المهام</button>
                    <button class="done-btn ${m.isTaskDone ? 'active' : ''}" onclick="toggleTaskStatus('${m.id}')">
                        ${m.isTaskDone ? 'تراجع' : 'تم'}
                    </button>
                </div>
            </div>
        `;
        cardsContainer.appendChild(card);
    });

    renderStats();
};

const renderStats = () => {
    const totalCollected = state.members.reduce((sum, m) => sum + m.paid, 0);
    const unpaidCount = state.members.filter(m => (m.required - m.paid) > 0).length;

    totalCollectedEl.innerText = totalCollected.toFixed(0);
    remainingCountEl.innerText = unpaidCount;
};

// Event Listeners
addMemberBtn.addEventListener('click', addMember);
memberInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addMember();
});

startOutingBtn.addEventListener('click', startOuting);
// We no longer use native listener for endOuting here since it's handled by modal

saveTaskBtn.addEventListener('click', saveTasks);
closeModalBtn.addEventListener('click', () => taskModal.classList.remove('active'));

// Initialize
loadState();
window.removeMember = removeMember;
window.updatePaid = updatePaid;
window.openTaskModal = openTaskModal;
window.showEndOutingModal = showEndOutingModal;
window.confirmEndOuting = confirmEndOuting;
window.hideModal = hideModal;
window.toggleTaskStatus = toggleTaskStatus;
window.render = render;
