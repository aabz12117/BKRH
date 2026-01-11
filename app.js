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

const confirmEndOuting = async (withReport) => {
    const reportBtn = document.getElementById('end-with-report-btn');
    const dangerBtn = document.getElementById('end-without-report-btn');
    const originalReportText = reportBtn.innerText;

    try {
        if (withReport) {
            reportBtn.innerText = 'جاري التجهيز... 📄';
            reportBtn.disabled = true;
            dangerBtn.disabled = true;
            await generateReport();
        }

        state = {
            members: [],
            leaderId: null,
            isActive: false
        };
        localStorage.removeItem('talat_bukra_state');
        hideModal('confirm-modal');
        render();
    } catch (error) {
        console.error('PDF Error:', error);
        alert('حدث خطأ أثناء إنشاء التقرير، حاول مرة أخرى.');
    } finally {
        reportBtn.innerText = originalReportText;
        reportBtn.disabled = false;
        dangerBtn.disabled = false;
    }
};

const generateReport = () => {
    return new Promise((resolve, reject) => {
        const leader = state.members.find(m => m.isLeader);
        const totalCollected = state.members.reduce((sum, m) => sum + m.paid, 0);
        const totalRequired = state.members.reduce((sum, m) => sum + m.required, 0);
        const collectionRate = totalRequired > 0 ? ((totalCollected / totalRequired) * 100).toFixed(1) : 0;
        const unpaidCount = state.members.filter(m => (m.required - m.paid) > 0).length;
        const completedTasks = state.members.filter(m => m.isTaskDone).length;
        const memberCount = state.members.length;
        const qattaAmount = state.members.length > 0 ? state.members[0].required : 0;

        const date = new Date().toLocaleDateString('ar-SA');
        const filenameDate = new Date().toISOString().split('T')[0];

        const reportContent = `
            <div style="direction: rtl; font-family: 'Tajawal', sans-serif; padding: 40px; color: #1e293b; background: white; border: 15px solid #f1f5f9;">
                <!-- Header Section -->
                <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 4px solid #6366f1; padding-bottom: 25px; margin-bottom: 35px;">
                    <div>
                        <h1 style="color: #6366f1; margin: 0; font-size: 36px; letter-spacing: -1px;">تقرير طلعة بكره 🌴</h1>
                        <p style="margin: 8px 0; color: #64748b; font-size: 16px;">ملخص شامل لإدارة الطلعة والمصاريف</p>
                    </div>
                    <div style="text-align: left; background: #f1f5f9; padding: 15px; border-radius: 12px;">
                        <p style="margin: 0; font-size: 14px; color: #475569;">تاريخ الصدور</p>
                        <p style="margin: 3px 0; font-weight: bold; font-size: 18px;">${date}</p>
                    </div>
                </div>

                <!-- Main Info Box -->
                <div style="background: linear-gradient(135deg, #6366f1, #4f46e5); color: white; padding: 25px; border-radius: 20px; margin-bottom: 35px; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <span style="opacity: 0.9; font-size: 14px;">رئيس الطلعة المختار</span>
                        <h2 style="margin: 5px 0 0 0; font-size: 28px;">${leader ? leader.name : '---'} 👑</h2>
                    </div>
                    <div style="text-align: left;">
                        <span style="opacity: 0.9; font-size: 14px;">مبلغ القطة الموحد</span>
                        <h2 style="margin: 5px 0 0 0; font-size: 28px;">${qattaAmount} ريال</h2>
                    </div>
                </div>

                <!-- Detailed Statistics Grid -->
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 35px;">
                    <div style="background: #f8fafc; padding: 15px; border-radius: 15px; border: 1px solid #e2e8f0; text-align: center;">
                        <span style="color: #64748b; font-size: 12px; display: block; margin-bottom: 5px;">إجمالي المطلوب</span>
                        <strong style="font-size: 20px; color: #1e293b;">${totalRequired} ريال</strong>
                    </div>
                    <div style="background: #eff6ff; padding: 15px; border-radius: 15px; border: 1px solid #bfdbfe; text-align: center;">
                        <span style="color: #2563eb; font-size: 12px; display: block; margin-bottom: 5px;">تم تحصيل</span>
                        <strong style="font-size: 20px; color: #1e40af;">${totalCollected} ريال</strong>
                    </div>
                    <div style="background: #f0fdf4; padding: 15px; border-radius: 15px; border: 1px solid #bbf7d0; text-align: center;">
                        <span style="color: #166534; font-size: 12px; display: block; margin-bottom: 5px;">نسبة التحصيل</span>
                        <strong style="font-size: 20px; color: #14532d;">${collectionRate}%</strong>
                    </div>
                    <div style="background: #fff7ed; padding: 15px; border-radius: 15px; border: 1px solid #ffedd5; text-align: center;">
                        <span style="color: #9a3412; font-size: 12px; display: block; margin-bottom: 5px;">عدد الأعضاء</span>
                        <strong style="font-size: 20px; color: #7c2d12;">${memberCount} شباب</strong>
                    </div>
                </div>

                <!-- Table Container -->
                <h3 style="margin-bottom: 15px; color: #1e293b; font-size: 20px;">كشف الأعضاء والمهام 📋</h3>
                <table style="width: 100%; border-collapse: separate; border-spacing: 0; margin-bottom: 40px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                    <thead>
                        <tr style="background: #f8fafc; color: #475569;">
                            <th style="padding: 12px 15px; text-align: right; border-bottom: 2px solid #e2e8f0; font-size: 14px;">#</th>
                            <th style="padding: 12px 15px; text-align: right; border-bottom: 2px solid #e2e8f0; font-size: 14px;">العضو</th>
                            <th style="padding: 12px 15px; text-align: center; border-bottom: 2px solid #e2e8f0; font-size: 14px;">المدفوع</th>
                            <th style="padding: 12px 15px; text-align: center; border-bottom: 2px solid #e2e8f0; font-size: 14px;">المتبقي</th>
                            <th style="padding: 12px 15px; text-align: right; border-bottom: 2px solid #e2e8f0; font-size: 14px;">المهام والمسؤوليات</th>
                            <th style="padding: 12px 15px; text-align: center; border-bottom: 2px solid #e2e8f0; font-size: 14px;">الحالة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${state.members.map((m, idx) => {
            const remaining = m.required - m.paid;
            const isPaid = remaining <= 0;
            const rowBg = idx % 2 === 0 ? '#ffffff' : '#f9fafb';
            return `
                                <tr style="background: ${rowBg};">
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; color: #94a3b8; font-size: 12px;">${idx + 1}</td>
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">
                                        ${m.name} ${m.isLeader ? '<span style="color: #6366f1;">(الرئيس)</span>' : ''}
                                    </td>
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; text-align: center; font-weight: bold;">${m.paid} ريال</td>
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; text-align: center; color: ${remaining > 0 ? '#ef4444' : '#10b981'}; font-weight: bold;">
                                        ${remaining > 0 ? remaining + ' ريال' : '✓ تم كامل'}
                                    </td>
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; font-size: 13px; line-height: 1.4; color: #475569; width: 200px;">
                                        ${m.tasks}
                                    </td>
                                    <td style="padding: 15px; border-bottom: 1px solid #f1f5f9; text-align: center;">
                                        <div style="font-size: 11px; margin-bottom: 4px; padding: 4px 8px; border-radius: 6px; background: ${isPaid ? '#dcfce7' : '#fee2e2'}; color: ${isPaid ? '#166534' : '#991b1b'}; display: inline-block;">
                                            ${isPaid ? 'المالية: مكتملة' : 'المالية: ناقصة'}
                                        </div>
                                        <div style="font-size: 11px; padding: 4px 8px; border-radius: 6px; background: ${m.isTaskDone ? '#dcfce7' : '#fef3c7'}; color: ${m.isTaskDone ? '#166534' : '#92400e'}; display: inline-block;">
                                            ${m.isTaskDone ? 'المهام: منجزة ✅' : 'المهام: جاري ⏳'}
                                        </div>
                                    </td>
                                </tr>
                            `;
        }).join('')}
                    </tbody>
                </table>

                <!-- Summary Footer -->
                <div style="background: #f1f5f9; padding: 25px; border-radius: 15px; text-align: center;">
                    <p style="margin: 0; color: #475569; font-size: 16px; font-weight: bold;">
                        إجمالي المهام المنجزة: <span style="color: #6366f1;">${completedTasks} من أصل ${memberCount}</span>
                    </p>
                    <div style="margin-top: 20px; color: #94a3b8; font-size: 12px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
                        تم توليد هذا التقرير آلياً عبر نظام **طلعة بكره**. شكراً لتعاونكم وبيض الله وجوهكم! ✨
                    </div>
                </div>
            </div>
        `;

        const template = document.getElementById('report-template');
        template.innerHTML = reportContent;
        template.style.display = 'block';

        const opt = {
            margin: 0,
            filename: `talat-bukra-report-${filenameDate}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, letterRendering: true },
            jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(template).save().then(() => {
            template.style.display = 'none';
            resolve();
        }).catch(reject);
    });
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
