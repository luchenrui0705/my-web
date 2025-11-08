// 全局图表实例存储
let charts = {};

// 碳排放系数（kg CO2/km）- 基于最新研究数据
const CARBON_FACTORS = {
    walking: 0,            // 步行不产生碳排放
    cycling: 0,            // 骑行不产生碳排放
    subway: 0.041,         // 地铁/轻轨
    bus: 0.105,            // 公交车
    taxi: 0.192,           // 出租车
    driving: 0.12,         // 普通小汽车
    driving_electric: 0.024, // 电动汽车（考虑电网排放）
    carpool: 0.06          // 拼车（按2人计算）
};

// 积分转换系数
const POINTS_FACTORS = {
    walking: 5,            // 每公里5积分
    cycling: 3,            // 每公里3积分
    subway: 2,             // 每公里2积分
    bus: 1,                // 每公里1积分
    taxi: 0,               // 出租车不奖励积分
    driving: 0,            // 开车不奖励积分
    driving_electric: 1,   // 电动汽车每公里1积分
    carpool: 2             // 拼车每公里2积分
};

// 积分兑换奖励目录
const REWARDS_CATALOG = [
    {
        id: 'eco_badge_1',
        name: '环保新手徽章',
        description: '完成5次绿色出行获得',
        points: 100,
        icon: '🌱',
        category: 'badge',
        rarity: 'common'
    },
    {
        id: 'eco_badge_2',
        name: '环保达人徽章',
        description: '减少碳排放100kg获得',
        points: 300,
        icon: '🌿',
        category: 'badge',
        rarity: 'rare'
    },
    {
        id: 'eco_badge_3',
        name: '低碳先锋徽章',
        description: '减少碳排放500kg获得',
        points: 800,
        icon: '🏆',
        category: 'badge',
        rarity: 'epic'
    },
    {
        id: 'tree_planting',
        name: '虚拟植树',
        description: '为环保项目贡献一棵树',
        points: 500,
        icon: '🌳',
        category: 'environmental',
        rarity: 'rare'
    },
    {
        id: 'eco_certificate',
        name: '环保荣誉证书',
        description: '可下载的环保成就证书',
        points: 1000,
        icon: '📜',
        category: 'certificate',
        rarity: 'epic'
    },
    {
        id: 'walking_tshirt',
        name: '步行达人T恤',
        description: '虚拟周边商品（实际活动中可兑换实物）',
        points: 1500,
        icon: '👕',
        category: 'merchandise',
        rarity: 'epic'
    },
    {
        id: 'bike_lights',
        name: '骑行安全灯',
        description: '骑行安全装备（实际活动中可兑换实物）',
        points: 2000,
        icon: '🚴',
        category: 'merchandise',
        rarity: 'epic'
    },
    {
        id: 'eco_tip',
        name: '环保小贴士',
        description: '专业环保生活建议包',
        points: 50,
        icon: '💡',
        category: 'knowledge',
        rarity: 'common'
    },
    {
        id: 'carbon_footprint_calculator',
        name: '专业碳足迹计算器',
        description: '高级碳足迹分析工具使用权',
        points: 200,
        icon: '📊',
        category: 'tool',
        rarity: 'rare'
    },
    {
        id: 'eco_pledge',
        name: '环保承诺墙',
        description: '在环保承诺墙上留下您的绿色宣言',
        points: 150,
        icon: '✍️',
        category: 'community',
        rarity: 'common'
    }
];

// 出行方式显示名称
const MODE_NAMES = {
    walking: '步行',
    cycling: '骑行',
    subway: '地铁',
    bus: '公交',
    taxi: '出租车',
    driving: '开车',
    driving_electric: '电动车',
    carpool: '拼车'
};

// 初始化应用
function initApp() {
    // 设置默认日期为今天
    document.getElementById('date').valueAsDate = new Date();
    
    // 加载本地数据
    loadUserData();
    
    // 绑定事件监听器
    document.getElementById('login-btn').addEventListener('click', openLoginModal);
    // 确保绑定在所有可能的关闭按钮上
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeLoginModal);
    });
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('travel-form').addEventListener('submit', handleTravelSubmit);

    // 绑定排行榜标签切换事件
    const rankingTabs = document.querySelectorAll('#ranking .tab-btn');
    rankingTabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-tab');
            
            // 切换按钮的激活状态
            rankingTabs.forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            
            // 切换内容的显示
            document.querySelectorAll('.ranking-section').forEach(section => {
                section.classList.remove('active');
                if (section.id === targetId) {
                    section.classList.add('active');
                }
            });
            // 每次切换时更新排行榜数据
            updateRankings();
        });
    });
    
    // 初始化排行榜
    updateRankings();
    
    // 初始化奖励目录
    initRewardsCatalog();
    
    // 尝试加载 Chart.js
    loadChartJs(() => {
        // Chart.js 加载完成后初始化图表
        initCharts();
        // 第一次更新数据
        updateUserData();
    });
    
    // 检查是否已登录
    checkLoginStatus();
    
    // 添加测试功能（方便控制台调试）
    setupTestFunctions();
    
    console.log('绿行计划应用初始化完成');
}

// 加载 Chart.js 库
function loadChartJs(callback) {
    // 假设在 HTML 中已经加载了，这里提供一个检查和后备方案
    if (window.Chart) {
        if (callback) callback();
        return;
    }
    
    try {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = function() {
            // 确保 Datalabels 插件也可用
            const datalabelsScript = document.createElement('script');
            datalabelsScript.src = 'https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2';
            datalabelsScript.onload = function() {
                if (callback) callback();
            };
            datalabelsScript.onerror = function() {
                 console.warn('加载 chartjs-plugin-datalabels 失败');
                 if (callback) callback(); // 即使插件失败也继续
            };
            document.head.appendChild(datalabelsScript);
        };
        script.onerror = function() {
            console.error('加载Chart.js失败');
            // 创建一个基础替代实现作为后备
            createChartFallback(callback);
        };
        // 开始加载Chart.js
        document.head.appendChild(script);
    } catch (e) {
        console.error('加载Chart.js时出错:', e);
        createChartFallback(callback);
    }
}

// 创建Chart.js的替代实现作为后备方案
function createChartFallback(callback) {
    // 创建一个非常基础的替代实现，确保应用不会崩溃
    window.Chart = function() { 
        return { 
            destroy: function() {}, 
            update: function() {}, 
            data: { datasets: [] } 
        }; 
    };
    window.Chart.defaults = { colors: [] };
    window.Chart.register = function() { return this; };
    
    // 继续执行回调，但显示警告信息
    showMessage('图表功能暂时不可用，但其他功能正常', 'info');
    if (callback) callback();
}

// ====================================================================
// 数据存储与获取
// ====================================================================

// 获取用户数据
function getUserData() {
    try {
        const currentUserId = localStorage.getItem('currentUserId');
        
        if (currentUserId && currentUserId !== 'guest') {
            const userDataStr = localStorage.getItem(`greenTravelUser_${currentUserId}`);
            if (userDataStr) {
                return JSON.parse(userDataStr);
            }
        }

        // 游客模式或用户数据不存在
        let tempRecords = [];
        let tempRewards = [];
        try {
            const tempRecordsStr = localStorage.getItem('tempTravelRecords');
            if (tempRecordsStr) {
                tempRecords = JSON.parse(tempRecordsStr) || [];
            }
            const tempRewardsStr = localStorage.getItem('tempUserRewards');
            if (tempRewardsStr) {
                tempRewards = JSON.parse(tempRewardsStr) || [];
            }
        } catch (e) {
            console.error('读取临时记录失败:', e);
        }
        
        const totalPoints = tempRecords.reduce((sum, r) => sum + (r.points || 0), 0) - tempRewards.reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
        
        // 重新计算游客模式下的 totalCarbonSaved
        const totalCarbonSaved = tempRecords.reduce((sum, r) => {
            if (r.mode && r.distance) {
                return sum + calculateCarbonSaved(r.mode, r.distance);
            }
            return sum;
        }, 0);


        return {
            username: '游客',
            userId: 'guest',
            totalPoints: Math.max(0, totalPoints),
            totalCarbonSaved: totalCarbonSaved,
            records: tempRecords,
            rewards: tempRewards
        };
    } catch (error) {
        console.error('获取用户数据时出错:', error);
        return {
            username: '游客',
            userId: 'guest',
            totalPoints: 0,
            totalCarbonSaved: 0,
            records: [],
            rewards: []
        };
    }
}

// 保存用户数据
function saveUserData(userData) {
    try {
        if (userData.userId && userData.userId !== 'guest') {
            localStorage.setItem(`greenTravelUser_${userData.userId}`, JSON.stringify(userData));
            // 删除了 updateUserInList 的调用，因为排行榜现在是动态获取所有用户数据
        } else {
            // 在游客模式下，只存储 records 和 rewards
            localStorage.setItem('tempTravelRecords', JSON.stringify(userData.records));
            localStorage.setItem('tempUserRewards', JSON.stringify(userData.rewards));
        }
    } catch (error) {
        console.error('保存用户数据时出错:', error);
        showMessage('保存数据失败，请稍后重试', 'error');
    }
}

// --------------------------------------------------------------------
// 新增函数：获取所有已登录用户的统计数据（用于排行榜）
// --------------------------------------------------------------------
function getAllLoggedInUsersData() {
    const users = [];
    // 迭代 over所有 localStorage 键
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        // 仅处理已登录用户的键
        if (key.startsWith('greenTravelUser_')) {
            try {
                const userDataStr = localStorage.getItem(key);
                const userData = JSON.parse(userDataStr);
                
                // 排除游客数据（虽然键名应该已经排除，但保险起见）
                if (userData && userData.userId && userData.userId !== 'guest') {
                    // 重新计算衍生指标以确保数据最新
                    const tripCount = Array.isArray(userData.records) ? userData.records.length : 0;
                    const totalPointsEarned = (userData.records || []).reduce((sum, r) => sum + (r.points || 0), 0);
                    const totalPointsSpent = (userData.rewards || []).reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
                    const totalPoints = Math.max(0, totalPointsEarned - totalPointsSpent);
                    
                    const totalCarbonSaved = (userData.records || []).reduce((sum, r) => {
                        if (r.mode && r.distance) {
                            return sum + calculateCarbonSaved(r.mode, r.distance);
                        }
                        return sum;
                    }, 0);

                    users.push({
                        userId: userData.userId,
                        username: userData.username,
                        totalPoints: totalPoints,
                        totalCarbonSaved: totalCarbonSaved,
                        tripCount: tripCount
                    });
                }
            } catch (e) {
                console.error(`解析用户数据失败 (${key}):`, e);
            }
        }
    }
    return users;
}
// --------------------------------------------------------------------


// 加载用户数据（并更新UI）
function loadUserData() {
    updateUserData();
    displayTravelHistory();
    initRewardsCatalog();
    updateRankings();
}


// ====================================================================
// 登录/登出逻辑
// ====================================================================

// 检查登录状态
function checkLoginStatus() {
    const userId = localStorage.getItem('currentUserId');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const currentUserSpan = document.getElementById('current-user');

    if (userId && userId !== 'guest') {
        const userData = getUserData();
        currentUserSpan.textContent = userData.username;
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-block';
    } else {
        localStorage.setItem('currentUserId', 'guest'); // 确保默认是游客模式
        currentUserSpan.textContent = '游客模式';
        loginBtn.style.display = 'inline-block';
        logoutBtn.style.display = 'none';
    }
}

// 打开登录模态框
function openLoginModal() {
    document.getElementById('login-modal').style.display = 'block';
    document.getElementById('username').focus();
}

// 关闭登录模态框
function closeLoginModal() {
    document.getElementById('login-modal').style.display = 'none';
}

// 检查用户名是否已存在
function isUsernameExists(username) {
    // 使用localStorage的键来检查用户是否存在
    return localStorage.getItem(`greenTravelUser_${username}`) !== null;
}

// 处理登录
function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    if (!username) {
        showMessage('请输入用户名', 'error');
        return;
    }

    // 简化处理：使用用户名作为userId
    const currentUserId = username;
    
    // 获取当前的游客数据（包括临时记录和奖励）
    const guestData = getUserData(); 
    
    // 检查用户是否存在
    const userExists = isUsernameExists(username);
    
    if (!userExists) {
        // 新用户注册
        localStorage.setItem('currentUserId', currentUserId);
        
        const userData = {
            username: username,
            userId: currentUserId,
            totalPoints: guestData.totalPoints, 
            totalCarbonEmission: 0,
            totalCarbonSaved: guestData.totalCarbonSaved, 
            records: guestData.records, 
            rewards: guestData.rewards 
        };
        
        // 保存新用户数据
        saveUserData(userData);
        
        // 清除临时记录和奖励
        localStorage.removeItem('tempTravelRecords');
        localStorage.removeItem('tempUserRewards');
        
        showMessage(`欢迎新用户 ${username}！游客数据已迁移。`, 'success');
    } else {
        // 用户登录
        localStorage.setItem('currentUserId', currentUserId);
        
        // 获取已有用户数据
        const userData = JSON.parse(localStorage.getItem(`greenTravelUser_${currentUserId}`));
        
        // 合并游客数据（如果有）
        if (guestData.records && guestData.records.length > 0) {
            // 仅合并未重复的记录（这里简化为直接追加）
            userData.records = [...guestData.records, ...userData.records];
            // 重新计算总和
            userData.totalPoints = userData.records.reduce((sum, r) => sum + (r.points || 0), 0) - userData.rewards.reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
            userData.totalCarbonSaved = userData.records.reduce((sum, r) => sum + calculateCarbonSaved(r.mode, r.distance), 0);
            // 保存更新后的数据
            saveUserData(userData);
            // 清除临时记录和奖励
            localStorage.removeItem('tempTravelRecords');
            localStorage.removeItem('tempUserRewards');
            showMessage(`用户 ${username} 登录成功！游客数据已合并。`, 'success');
        } else {
            showMessage(`用户 ${username} 登录成功！`, 'success');
        }
    }
    
    checkLoginStatus();
    loadUserData();
    closeLoginModal();
}

// 处理登出
function handleLogout() {
    if (!confirm('确定要退出登录吗？您的当前数据将转为游客临时保存。')) {
        return;
    }
    // 退出时不清除 currentUserId，而是将其设为 'guest'
    localStorage.setItem('currentUserId', 'guest');
    
    // 将当前用户数据转存为游客临时数据（如果不是游客）
    // 这一步在 getUserData/saveUserData 中已被简化处理，这里只需确保状态切换
    
    checkLoginStatus();
    loadUserData();
    showMessage('您已成功退出', 'success');
}


// ====================================================================
// 核心计算与记录
// ====================================================================

// 处理出行记录提交
function handleTravelSubmit(e) {
    e.preventDefault();
    
    if (getUserData().userId === 'guest' && !confirm('您当前处于游客模式，记录将被临时保存。登录后可永久保存并参与排名。是否继续？')) {
        return;
    }
    
    const travelMode = document.getElementById('travel-mode').value;
    const distance = parseFloat(document.getElementById('distance').value);
    const date = document.getElementById('date').value;
    const notes = document.getElementById('notes').value;
    
    // 验证距离
    if (distance <= 0 || distance > 500) {
        showMessage('请输入有效的距离（0.1-500公里）。', 'error');
        return;
    }
    
    // 计算碳排放和积分
    const carbonEmission = calculateCarbonEmission(travelMode, distance);
    const pointsEarned = calculatePoints(travelMode, distance);
    
    // 保存记录
    saveTravelRecord({
        mode: travelMode,
        distance: distance,
        date: date,
        notes: notes,
        carbonEmission: carbonEmission,
        points: pointsEarned,
        timestamp: new Date().toISOString()
    });
    
    // 显示成功消息
    const message = pointsEarned > 0 
        ? `记录成功！您获得了 ${pointsEarned} 积分。` 
        : '记录成功！感谢您记录出行数据。';
    showMessage(message, 'success');
    
    // 重置表单
    document.getElementById('travel-form').reset();
    document.getElementById('date').valueAsDate = new Date();
    
    // 滚动到数据看板查看结果
    document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// 精确计算碳排放量
function calculateCarbonEmission(mode, distance) {
    // 基础碳排放量
    let baseEmission = distance * (CARBON_FACTORS[mode] || 0);
    
    // 考虑不同因素进行调整
    // 1. 距离因子：长距离出行的碳效率通常更高
    if (distance > 50) {
        baseEmission *= 0.95; // 5%的效率提升
    }
    
    // 2. 对于公共交通，考虑满载率
    if (mode === 'bus' || mode === 'subway') {
        // 模拟不同时段的满载率
        const hour = new Date().getHours();
        if (hour >= 7 && hour <= 9 || hour >= 17 && hour <= 19) {
            baseEmission *= 0.7; // 高峰时段，满载率高，人均碳排放低
        } else {
            baseEmission *= 0.9; // 非高峰时段
        }
    }
    
    return Math.round(baseEmission * 100) / 100; // 保留两位小数
}

// 计算获得的积分
function calculatePoints(mode, distance) {
    let basePoints = distance * (POINTS_FACTORS[mode] || 0);
    
    // 特殊奖励
    // 1. 首次使用绿色出行方式的奖励
    if (POINTS_FACTORS[mode] > 0 && isFirstUseOfMode(mode)) {
        basePoints += 50; // 额外50积分奖励
    }
    
    // 2. 长距离绿色出行奖励
    if (POINTS_FACTORS[mode] > 0 && distance > 10) {
        basePoints *= 1.2; // 20%的额外奖励
    }
    
    return Math.round(basePoints);
}

// 检查是否是首次使用该出行方式
function isFirstUseOfMode(mode) {
    const userData = getUserData();
    return !userData.records.some(record => record.mode === mode);
}

// 保存出行记录
function saveTravelRecord(record) {
    try {
        let userData = getUserData();

        const newRecord = {
            id: `record_${Date.now()}`,
            ...record
        };

        if (!Array.isArray(userData.records)) {
            userData.records = [];
        }
        // 新记录放在前面
        userData.records.unshift(newRecord);

        // 重新计算总积分
        const totalPointsEarned = userData.records.reduce((sum, r) => sum + (r.points || 0), 0);
        const totalPointsSpent = userData.rewards.reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
        userData.totalPoints = Math.max(0, totalPointsEarned - totalPointsSpent);
        
        // 重新计算总减排
        userData.totalCarbonSaved = userData.records.reduce((sum, r) => sum + calculateCarbonSaved(r.mode, r.distance), 0);

        saveUserData(userData);

        updateUserData();

        if (userData.userId === 'guest') {
            showMessage('记录已临时保存，登录后可永久保存。', 'info');
        }

    } catch (error) {
        console.error('保存出行记录时出错:', error);
        showMessage('保存记录失败，请稍后重试', 'error');
    }
}

// 计算与开车相比减少的碳排放量
function calculateCarbonSaved(mode, distance) {
    if (mode === 'driving' || mode === 'taxi') {
        return 0; // 这些方式不计算减少量
    }
    
    // 假设替换为普通开车
    const drivingCarbon = distance * CARBON_FACTORS.driving;
    const actualCarbon = distance * (CARBON_FACTORS[mode] || 0);
    
    return Math.max(0, drivingCarbon - actualCarbon);
}


// ====================================================================
// UI 更新与展示
// ====================================================================

// 更新用户数据显示
function updateUserData() {
    try {
        const userData = getUserData(); 
        const safeUserData = { 
            totalPoints: 0, 
            totalCarbonSaved: 0, 
            records: [], 
            ...userData 
        };
        
        // 首页概览
        const totalPointsElement = document.getElementById('total-points');
        if (totalPointsElement) {
            totalPointsElement.textContent = safeUserData.totalPoints || 0;
        }
        const carbonSavedElement = document.getElementById('carbon-saved');
        if (carbonSavedElement) {
            const carbonSaved = parseFloat(safeUserData.totalCarbonSaved) || 0;
            carbonSavedElement.textContent = carbonSaved.toFixed(2) + ' kg';
        }
        const tripCountElement = document.getElementById('trip-count');
        if (tripCountElement) {
            tripCountElement.textContent = Array.isArray(safeUserData.records) ? safeUserData.records.length : 0;
        }
        
        // 积分兑换页的当前积分
        const userPointsElement = document.getElementById('user-points');
        if (userPointsElement) {
            userPointsElement.textContent = safeUserData.totalPoints || 0;
        }

        // 更新图表（异步执行以确保 DOM 已完成）
        updateChart();
        
        // 更新历史记录
        displayTravelHistory(safeUserData.records);

    } catch (error) {
        console.error('更新用户数据显示时出错:', error);
        showMessage('数据加载出现问题，请刷新页面重试', 'error');
    }
}

// 显示出行历史
function displayTravelHistory(records = getUserData().records) {
    const historyList = document.getElementById('history-list');
    
    if (records.length === 0) {
        historyList.innerHTML = '暂无出行记录';
        return;
    }
    
    // 按日期降序排序并只显示最近5条
    const sortedRecords = [...records]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5); 

    historyList.innerHTML = '';
    sortedRecords.forEach(record => {
        const modeName = MODE_NAMES[record.mode] || record.mode;
        // 格式化日期
        const formattedDate = new Date(record.date).toLocaleDateString('zh-CN');
        const carbonSaved = calculateCarbonSaved(record.mode, record.distance).toFixed(2);
        
        const item = document.createElement('div');
        item.className = 'history-item';
        item.innerHTML = `
            <div class="history-details">
                <strong>${formattedDate}</strong> 
                <span>方式：${modeName}</span>
                <span>距离：${record.distance} km</span>
                <span>减排：${carbonSaved} kg</span>
            </div>
            <div class="history-points">+${record.points} 积分</div>
        `;
        historyList.appendChild(item);
    });
}

// ====================================================================
// 消息提示
// ====================================================================

function showMessage(message, type = 'info', duration = 3000) {
    const box = document.getElementById('message-box');
    
    // 清除旧的样式和内容
    box.className = '';
    box.textContent = message;
    
    // 添加新的样式
    box.classList.add(`message-box-${type}`);
    box.style.display = 'block';
    
    // 自动隐藏
    clearTimeout(box.timer);
    box.timer = setTimeout(() => {
        box.style.display = 'none';
    }, duration);
}

// ====================================================================
// 排行榜逻辑 (已修改，只使用已登录用户的真实数据)
// ====================================================================

// 更新排行榜
function updateRankings() {
    try {
        // 获取所有已登录用户的真实数据
        const loggedInUsers = getAllLoggedInUsersData(); 

        // 1. 积分榜 (按总积分降序)
        const pointsSortedUsers = loggedInUsers.sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));
        displayRanking('points-ranking', pointsSortedUsers, 'totalPoints', '积分', 'points');

        // 2. 碳减排榜 (按总减排降序)
        const carbonSortedUsers = loggedInUsers.sort((a, b) => (b.totalCarbonSaved || 0) - (a.totalCarbonSaved || 0));
        displayRanking('carbon-ranking', carbonSortedUsers, 'totalCarbonSaved', 'kg CO2', 'carbon');
        
        // 3. 出行次数榜 (按出行次数降序)
        const tripCountSortedUsers = loggedInUsers.sort((a, b) => (b.tripCount || 0) - (a.tripCount || 0));
        displayRanking('trips-ranking', tripCountSortedUsers, 'tripCount', '次', 'trips');
        
    } catch (error) {
        console.error('更新排行榜时出错:', error);
    }
}

// 显示排行榜
function displayRanking(containerId, users, field, unit, type) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';
    
    // 添加标题
    const title = document.createElement('h3');
    title.className = 'ranking-title';
    const typeLabels = { 
        carbon: '低碳减排排行榜', 
        points: '积分排行榜', 
        trips: '出行次数排行榜' 
    };
    title.textContent = `${typeLabels[type] || ''} TOP 10`;
    container.appendChild(title);

    // 创建排行榜容器
    const rankingList = document.createElement('div');
    rankingList.className = 'ranking-list';

    // 获取当前用户ID
    const currentUserId = localStorage.getItem('currentUserId');

    if (users.length === 0) {
        rankingList.innerHTML = `<p style="text-align: center; color: var(--light-text);">暂无登录用户数据进行排名。</p>`;
        container.appendChild(rankingList);
        return;
    }

    // 显示前10名用户
    const topUsers = users.slice(0, 10);
    topUsers.forEach((user, index) => {
        const item = document.createElement('div');
        // 添加高亮自己的样式
        if (user.userId === currentUserId && currentUserId !== 'guest') {
            item.className = 'ranking-item current-user-rank';
        } else {
            item.className = 'ranking-item';
        }
        
        // 获取得分，并格式化碳排放得分
        let score = user[field];
        if (type === 'carbon') {
            score = (parseFloat(score) || 0).toFixed(2);
        } else {
             score = Math.round(score || 0);
        }

        // 添加排名
        const rankSpan = document.createElement('span');
        const rank = index + 1;
        
        // 前三名显示奖牌
        if (rank < 4) {
            const medals = ['🥇', '🥈', '🥉'];
            rankSpan.className = `medal medal-${rank}`;
            rankSpan.textContent = medals[rank - 1];
        } else {
            rankSpan.className = 'rank';
            rankSpan.textContent = rank;
        }
        item.appendChild(rankSpan);

        // 添加用户信息
        const userInfo = document.createElement('span');
        userInfo.className = 'ranking-info';
        userInfo.textContent = user.username;
        item.appendChild(userInfo);

        // 添加分数
        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'ranking-score';
        scoreSpan.textContent = `${score} ${unit}`;
        item.appendChild(scoreSpan);
        
        rankingList.appendChild(item);
    });

    container.appendChild(rankingList);
}

// ====================================================================
// 积分兑换逻辑
// ====================================================================

// 获取稀有度标签
function getRarityLabel(rarity) {
    const labels = {
        common: '普通',
        rare: '稀有',
        epic: '史诗',
        legendary: '传说'
    };
    return labels[rarity] || '普通';
}

// 初始化奖励目录
function initRewardsCatalog() {
    try {
        const userData = getUserData();
        const userRewards = userData.rewards || [];
        const finalRewardsContainer = document.getElementById('rewards-catalog');
        const userRewardsContainer = document.getElementById('user-rewards-container');

        if (!finalRewardsContainer || !userRewardsContainer) return;

        finalRewardsContainer.innerHTML = '';
        
        // 创建奖励项目
        REWARDS_CATALOG.forEach(reward => {
            // 检查是否已兑换
            const isRedeemed = userRewards.some(r => r.id === reward.id);
            // 检查积分是否足够
            const canAfford = userData.totalPoints >= reward.points;
            
            const rewardItem = document.createElement('div');
            rewardItem.className = `reward-item ${isRedeemed ? 'redeemed' : ''} ${!canAfford ? 'unavailable' : ''}`;
            rewardItem.dataset.id = reward.id;
            rewardItem.dataset.points = reward.points;
            
            // 根据稀有度添加样式
            rewardItem.classList.add(`rarity-${reward.rarity}`);

            rewardItem.innerHTML = `
                <div class="reward-icon">${reward.icon}</div>
                <div class="reward-info">
                    <h3 class="reward-name">${reward.name}</h3>
                    <p class="reward-description">${reward.description}</p>
                    <div class="reward-meta">
                        <span class="reward-points">${reward.points} 积分</span>
                        <span class="reward-rarity">${getRarityLabel(reward.rarity)}</span>
                    </div>
                </div>
                <div class="reward-actions">
                    ${isRedeemed 
                        ? '<button class="btn btn-secondary disabled" disabled>已兑换</button>' 
                        : `<button class="btn btn-primary ${!canAfford ? 'disabled' : 'exchange-btn'}" ${!canAfford ? 'disabled' : ''}> 
                            立即兑换 
                           </button>` 
                    }
                </div>
            `;
            finalRewardsContainer.appendChild(rewardItem);
        });

        // 移除旧的事件监听器，避免重复绑定
        document.querySelectorAll('.exchange-btn').forEach(oldBtn => {
            oldBtn.removeEventListener('click', handleExchangeReward);
        });

        // 添加新的事件监听器
        document.querySelectorAll('.exchange-btn').forEach(btn => {
            btn.addEventListener('click', handleExchangeReward);
        });
        
        // 显示用户已兑换的奖励
        displayUserRewards(userRewards, userRewardsContainer);

    } catch (error) {
        console.error('初始化奖励目录时出错:', error);
        showMessage('奖励目录加载失败，请刷新页面重试', 'error');
    }
}

// 处理积分兑换
function handleExchangeReward(e) {
    try {
        const rewardItem = e.target.closest('.reward-item');
        if (!rewardItem) return;
        
        const rewardId = rewardItem.dataset.id;
        const requiredPoints = parseInt(rewardItem.dataset.points);

        // 获取奖励详情
        const reward = REWARDS_CATALOG.find(r => r.id === rewardId);
        if (!reward) {
            showMessage('找不到该奖励信息', 'error');
            return;
        }
        
        let userData = getUserData();
        
        if (userData.userId === 'guest') {
            showMessage('请先登录以兑换奖励。', 'error');
            return;
        }
        
        if (userData.totalPoints < requiredPoints) {
            showMessage('积分不足，无法兑换。', 'error');
            return;
        }
        
        if (userData.rewards.some(r => r.id === rewardId)) {
            showMessage('您已兑换过此奖励。', 'info');
            return;
        }

        if (!confirm(`确定花费 ${requiredPoints} 积分兑换 ${reward.name} 吗？`)) {
            return;
        }

        // 扣除积分并记录兑换
        userData.totalPoints -= requiredPoints;
        const newReward = {
            id: rewardId,
            rewardName: reward.name,
            rewardIcon: reward.icon,
            pointsSpent: requiredPoints,
            timestamp: new Date().toISOString()
        };
        
        if (!Array.isArray(userData.rewards)) {
            userData.rewards = [];
        }
        userData.rewards.push(newReward);

        // 保存数据
        saveUserData(userData);
        
        // 更新 UI
        updateUserData();
        initRewardsCatalog(); // 重新渲染目录以更新状态
        
        // 显示成功消息和弹窗
        showMessage(`成功兑换 ${reward.name}！扣除 ${requiredPoints} 积分。`, 'success');
        showRewardRedemptionModal(reward);

    } catch (error) {
        console.error('处理兑换时出错:', error);
        showMessage('兑换失败，请稍后重试', 'error');
    }
}

// 显示用户已兑换的奖励
function displayUserRewards(userRewards, container) {
    if (!container) return;
    
    // 移除旧列表，重新添加
    let rewardsList = container.querySelector('.user-rewards-list');
    if (rewardsList) rewardsList.remove();
    
    if (!userRewards || userRewards.length === 0) {
        const noRewardsMsg = document.createElement('p');
        noRewardsMsg.textContent = '暂无已兑换奖励。';
        container.appendChild(noRewardsMsg);
        return;
    }
    
    rewardsList = document.createElement('div');
    rewardsList.className = 'user-rewards-list';

    // 按时间倒序排序
    const sortedRewards = [...userRewards].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedRewards.forEach(reward => {
        const rewardCard = document.createElement('div');
        rewardCard.className = 'user-reward-card';
        
        // 格式化日期
        const formattedDate = new Date(reward.timestamp).toLocaleString('zh-CN', { 
            year: 'numeric', 
            month: '2-digit', 
            day: '2-digit', 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        rewardCard.innerHTML = `
            <div class="user-reward-icon">${reward.rewardIcon || '🎁'}</div>
            <div class="user-reward-info">
                <h4 class="user-reward-name">${reward.rewardName}</h4>
                <p class="user-reward-date">兑换时间：${formattedDate}</p>
            </div>
            <div class="user-reward-points">-${reward.pointsSpent}</div>
        `;
        rewardsList.appendChild(rewardCard);
    });
    
    container.appendChild(rewardsList);
}

// 显示奖励兑换成功弹窗
function showRewardRedemptionModal(reward) {
    try {
        let modal = document.getElementById('reward-redemption-modal');
        let modalContent = modal.querySelector('.modal-content');

        if (!modalContent) {
            // 初始化内容结构
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>兑换成功！</h3>
                        <button class="close-btn" id="close-reward-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="success-icon">🎉</div>
                        <h4 id="modal-reward-name"></h4>
                        <p id="modal-reward-description"></p>
                        <div class="reward-icon-large" id="modal-reward-icon"></div>
                        <p class="final-message">感谢您对绿色出行的贡献！</p>
                    </div>
                </div>
            `;
             modalContent = modal.querySelector('.modal-content');
            document.getElementById('close-reward-modal').addEventListener('click', () => {
                modal.style.display = 'none';
            });
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.style.display = 'none';
            });
        }
        
        document.getElementById('modal-reward-name').textContent = reward.name;
        document.getElementById('modal-reward-description').textContent = reward.description;
        document.getElementById('modal-reward-icon').textContent = reward.icon;

        modal.style.display = 'block';
        
    } catch (error) {
        console.error('显示兑换成功弹窗时出错:', error);
    }
}


// ====================================================================
// 图表逻辑 (Chart.js)
// ====================================================================

function initCharts() {
    // 初始化三个图表
    initModeDistributionChart();
    initCarbonEmissionTrendChart();
    initPointsTrendChart();
    initEnvironmentalAchievementsChart();
}

// 初始化出行方式分布图表
function initModeDistributionChart() {
    const ctx = document.getElementById('mode-distribution');
    if (!ctx || !window.Chart) return;
    
    charts.modeDistribution = new Chart(ctx.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    'rgba(75, 192, 192, 0.8)',
                    'rgba(153, 102, 255, 0.8)',
                    'rgba(255, 99, 132, 0.8)',
                    'rgba(255, 159, 64, 0.8)',
                    'rgba(54, 162, 235, 0.8)',
                    'rgba(201, 203, 207, 0.8)',
                    'rgba(255, 205, 86, 0.8)'
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '出行方式分布'
                },
                legend: {
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(tooltipItem) {
                            return `${tooltipItem.label}: ${tooltipItem.raw} 次`;
                        }
                    }
                }
            }
        }
    });
}

// 初始化碳排放趋势图表
function initCarbonEmissionTrendChart() {
    const ctx = document.getElementById('carbon-emission-trend');
    if (!ctx || !window.Chart) return;
    
    charts.carbonTrend = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: '碳排放 (kg)',
                data: [],
                borderColor: 'rgba(255, 99, 132, 1)',
                backgroundColor: 'rgba(255, 99, 132, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: '碳减排 (kg)',
                data: [],
                borderColor: 'rgba(75, 192, 192, 1)',
                backgroundColor: 'rgba(75, 192, 192, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '近7天碳排放与减排趋势'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: '碳排放/减排 (kg)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: '日期'
                    }
                }
            }
        }
    });
}

// 初始化积分趋势图表
function initPointsTrendChart() {
    const ctx = document.getElementById('points-trend');
    if (!ctx || !window.Chart) return;
    
    charts.pointsTrend = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: '积分获取',
                data: [],
                backgroundColor: 'rgba(156, 39, 176, 0.7)',
                borderColor: 'rgba(156, 39, 176, 1)',
                borderWidth: 1
            }, {
                label: '积分消耗',
                data: [],
                backgroundColor: 'rgba(255, 99, 132, 0.7)',
                borderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '近7天积分获取与消耗趋势'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: '积分'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: '日期'
                    }
                }
            }
        }
    });
}

// 初始化环保成果概览图表 (雷达图)
function initEnvironmentalAchievementsChart() {
    const ctx = document.getElementById('environmental-achievements');
    if (!ctx || !window.Chart) return;
    
    charts.achievements = new Chart(ctx.getContext('2d'), {
        type: 'radar',
        data: {
            labels: ['总出行次数', '总减少碳排放 (kg)', '总获得积分', '绿色出行比例 (%)', '活跃天数 (天)'],
            datasets: [{
                label: '当前成就',
                data: [0, 0, 0, 0, 0],
                fill: true,
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                borderColor: 'rgba(75, 192, 192, 1)',
                pointBackgroundColor: 'rgba(75, 192, 192, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(75, 192, 192, 1)'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '环保成果概览 (雷达图)'
                }
            },
            scales: {
                r: {
                    angleLines: {
                        display: true
                    },
                    suggestedMin: 0,
                    pointLabels: {
                        font: {
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

// 更新所有图表数据
function updateChart() {
    const userData = getUserData();
    const records = userData.records || [];
    
    if (charts.modeDistribution) {
        updateModeDistributionChart(records);
    }
    if (charts.carbonTrend && charts.pointsTrend && charts.achievements) {
        updateTrendCharts(records);
        updateEnvironmentalAchievementsChart(records, userData);
    } else if (!window.Chart) {
        // 如果 Chart.js 未加载，则不执行任何操作
        return;
    }
}


// 更新出行方式分布图表
function updateModeDistributionChart(records) {
    if (!charts.modeDistribution) return;

    const modeCounts = calculateModeCounts(records);
    const labels = Object.keys(modeCounts).map(mode => MODE_NAMES[mode] || mode);
    const data = Object.values(modeCounts);

    charts.modeDistribution.data.labels = labels;
    charts.modeDistribution.data.datasets[0].data = data;
    charts.modeDistribution.update();
}

// 更新趋势图表（碳排放和积分）
function updateTrendCharts(records) {
    if (!charts.carbonTrend || !charts.pointsTrend) return;

    // 筛选出最近7天的记录
    const recentRecords = filterRecordsByDays(records, 7);
    
    // 按日期分组
    const groupedData = groupByDate(recentRecords);
    
    // 获取过去7天的日期标签
    const dates = getLastNDays(7);
    
    // 准备碳排放/减排数据
    const emissionData = dates.map(date => groupedData[date] 
        ? groupedData[date].reduce((sum, r) => sum + r.carbonEmission, 0)
        : 0
    );
    const savedData = dates.map(date => groupedData[date] 
        ? groupedData[date].reduce((sum, r) => sum + calculateCarbonSaved(r.mode, r.distance), 0)
        : 0
    );
    
    // 准备积分获取/消耗数据
    const earnedPoints = dates.map(date => groupedData[date] 
        ? groupedData[date].reduce((sum, r) => sum + (r.points || 0), 0)
        : 0
    );

    // 积分消耗数据（需要合并出行记录和兑换记录）
    const userData = getUserData();
    const recentRewards = filterRewardsByDays(userData.rewards || [], 7);
    const rewardsGroupedByDate = groupByDate(recentRewards.map(r => ({ ...r, date: r.timestamp.split('T')[0] })));
    
    const spentPoints = dates.map(date => rewardsGroupedByDate[date]
        ? rewardsGroupedByDate[date].reduce((sum, r) => sum + (r.pointsSpent || 0), 0)
        : 0
    );

    // 更新碳排放趋势图表
    charts.carbonTrend.data.labels = dates;
    charts.carbonTrend.data.datasets[0].data = emissionData;
    charts.carbonTrend.data.datasets[1].data = savedData;
    charts.carbonTrend.update();

    // 更新积分趋势图表
    charts.pointsTrend.data.labels = dates;
    charts.pointsTrend.data.datasets[0].data = earnedPoints;
    charts.pointsTrend.data.datasets[1].data = spentPoints;
    charts.pointsTrend.update();
}

// 更新环保成果概览图表
function updateEnvironmentalAchievementsChart(records, userData) {
    if (!charts.achievements || !records.length) return;

    // 计算各项成就指标
    const totalRecords = records.length;
    // 总减少碳排放
    const totalCarbonSaved = records.reduce((sum, record) => sum + calculateCarbonSaved(record.mode, record.distance), 0);
    // 总获得积分
    const totalPointsEarned = records.reduce((sum, record) => sum + (record.points || 0), 0); 
    
    // 计算绿色出行比例
    const greenModes = ['walking', 'cycling', 'subway', 'bus', 'carpool', 'driving_electric'];
    const greenRecords = records.filter(record => greenModes.includes(record.mode)).length;
    const greenRatio = totalRecords > 0 ? Math.round((greenRecords / totalRecords) * 100) : 0;
    
    // 计算活跃天数
    const uniqueDates = new Set(records.map(record => record.date.split('T')[0]));
    const activeDays = uniqueDates.size;

    // 更新图表
    charts.achievements.data.datasets[0].data = [
        totalRecords,
        Number(totalCarbonSaved.toFixed(2)),
        totalPointsEarned,
        greenRatio,
        activeDays
    ];
    charts.achievements.update();
}


// ====================================================================
// 工具函数
// ====================================================================

// 计算各出行方式的统计次数
function calculateModeCounts(records) {
    const counts = {};
    
    records.forEach(record => {
        if (record.mode) {
            counts[record.mode] = (counts[record.mode] || 0) + 1;
        }
    });
    
    return counts;
}

// 按日期分组记录数据
function groupByDate(records) {
    const grouped = {};
    records.forEach(record => {
        const date = record.date.split('T')[0]; // 获取日期部分（不含时间）
        if (!grouped[date]) {
            grouped[date] = [];
        }
        grouped[date].push(record);
    });
    return grouped;
}

// 获取过去 N 天的日期（格式：YYYY-MM-DD）
function getLastNDays(n) {
    const dates = [];
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
}

// 过滤记录：获取最近 N 天的记录
function filterRecordsByDays(records, days) {
    if (days === 'all' || !records) return records || [];
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return records.filter(record => {
        const recordDate = new Date(record.date);
        // 忽略无效日期
        if (isNaN(recordDate.getTime())) return false; 
        
        // 仅保留从 cutoffDate 当天开始的记录
        return recordDate >= cutoffDate;
    });
}

// 过滤奖励：获取最近 N 天的奖励
function filterRewardsByDays(rewards, days) {
    if (days === 'all' || !rewards) return rewards || [];
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return rewards.filter(reward => {
        // rewards 记录使用的是 timestamp (ISO 8601 格式)
        const rewardDate = new Date(reward.timestamp);
        if (isNaN(rewardDate.getTime())) return false; 
        
        return rewardDate >= cutoffDate;
    });
}


// ====================================================================
// 数据导出
// ====================================================================

function getDataForExport(dateRange) {
    const userData = getUserData();
    const records = userData.records || [];
    
    let days = dateRange;
    if (dateRange === 'all') {
        days = records.length + 1; // 确保包含所有记录
    } else {
        days = parseInt(dateRange);
    }
    
    // 筛选记录
    const filteredRecords = filterRecordsByDays(records, days);

    // 格式化输出数据
    return filteredRecords.map(record => {
        const modeName = MODE_NAMES[record.mode] || record.mode;
        const carbonSaved = calculateCarbonSaved(record.mode, record.distance);
        
        return {
            date: record.date.split('T')[0],
            mode: modeName,
            distance: record.distance,
            carbonEmission: record.carbonEmission.toFixed(2),
            carbonSaved: carbonSaved.toFixed(2),
            points: record.points
        };
    });
}

function exportToCSV() {
    const dateRange = document.getElementById('export-date-range').value;
    const records = getDataForExport(dateRange);

    if (records.length === 0) {
        showMessage('没有可导出的数据', 'info');
        return;
    }

    // CSV表头
    const headers = ['日期', '交通方式', '距离(公里)', '碳排放量(kg)', '碳减排量(kg)', '获得积分'];
    // 构建CSV内容
    let csvContent = headers.join(',') + '\n';
    
    records.forEach(record => {
        const row = [
            record.date,
            record.mode,
            record.distance,
            record.carbonEmission,
            record.carbonSaved,
            record.points
        ].join(',');
        csvContent += row + '\n';
    });

    downloadFile('绿行计划_出行记录.csv', csvContent, 'text/csv;charset=utf-8;');
    showMessage('数据已导出为 CSV 文件', 'success');
}

function exportToJSON() {
    const dateRange = document.getElementById('export-date-range').value;
    const records = getDataForExport(dateRange);

    if (records.length === 0) {
        showMessage('没有可导出的数据', 'info');
        return;
    }

    const jsonContent = JSON.stringify(records, null, 2);
    
    downloadFile('绿行计划_出行记录.json', jsonContent, 'application/json;charset=utf-8;');
    showMessage('数据已导出为 JSON 文件', 'success');
}

function downloadFile(fileName, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    
    document.body.appendChild(a);
    a.click();
    
    // 清理
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(a.href);
    }, 100);
}

function setupExportButtonListeners() {
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const exportJsonBtn = document.getElementById('export-json-btn');
    
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', exportToCSV);
    }
    
    if (exportJsonBtn) {
        exportJsonBtn.addEventListener('click', exportToJSON);
    }
}

// ====================================================================
// 测试和清理函数 (仅用于调试)
// ====================================================================

// 设置测试功能
function setupTestFunctions() {
    window.clearAllData = clearAllData;
    console.log('测试功能已设置: clearAllData()');
}



// 清除所有数据
function clearAllData() {
    if (confirm('确定要清除当前用户的数据吗？此操作将保留其他用户的排行榜信息。')) {
        const currentUserId = localStorage.getItem('currentUserId');
        
        // 只清除当前用户的数据（如果已登录）
        if (currentUserId && currentUserId !== 'guest') {
            localStorage.removeItem(`greenTravelUser_${currentUserId}`);
        }
        
        // 清除临时数据和会话数据
        localStorage.removeItem('tempTravelRecords');
        localStorage.removeItem('tempUserRewards');
        localStorage.removeItem('users'); // 旧数据格式
        
        // 恢复到游客模式
        localStorage.setItem('currentUserId', 'guest');
        
        checkLoginStatus();
        loadUserData();
        console.log('当前用户数据已清除，排行榜数据已保留');
        showMessage('当前用户数据已清除，排行榜数据已保留。', 'success');
    }
}


// 确保在 DOM 已就绪时初始化应用
function onDocumentReady() {
    try {
        initApp();
        setupExportButtonListeners();
    } catch (e) {
        console.error('初始化应用时出错:', e);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDocumentReady);
} else {
    onDocumentReady();
}