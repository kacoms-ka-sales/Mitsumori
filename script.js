// グローバル変数
let calculatedData = {
    devPm: 0,
    pmPm: 0,
    plPm: 0,
    totalPm: 0,
    estimatedCost: 0,
    ratios: [],
    similarCases: [],
    roleBreakdown: {
        PM: { pm: 0, cost: 0 },
        PL: { pm: 0, cost: 0 },
        SE: { pm: 0, cost: 0 },
        PG: { pm: 0, cost: 0 }
    }
};

let competitorIdCounter = 1;

// デフォルト係数
const defaultCoefficients = {
    screen: {
        lv1: { min: 0.05, typical: 0.08, max: 0.12, role: 'PG' },
        lv2: { min: 0.10, typical: 0.15, max: 0.25, role: 'PG' },
        lv3: { min: 0.20, typical: 0.35, max: 0.55, role: 'SE' },
        lv4: { min: 0.45, typical: 0.75, max: 1.10, role: 'SE' },
        lv5: { min: 0.80, typical: 1.20, max: 1.80, role: 'SE' }
    },
    if: { min: 0.20, typical: 0.40, max: 0.70, role: 'SE' },
    report: { min: 0.10, typical: 0.25, max: 0.45, role: 'PG' },
    batch: { min: 0.10, typical: 0.20, max: 0.40, role: 'SE' },
    migration: {
        small: { min: 0.3, typical: 0.6, max: 1.0, role: 'SE' },
        medium: { min: 0.8, typical: 1.5, max: 2.5, role: 'SE' },
        large: { min: 1.5, typical: 3.0, max: 5.0, role: 'SE' }
    },
    auth: { min: 0.3, typical: 0.6, max: 1.0, role: 'SE' },
    performance: { min: 0.2, typical: 0.5, max: 1.0, role: 'SE' },
    security: { min: 0.2, typical: 0.4, max: 0.8, role: 'SE' },
    audit: { min: 0.2, typical: 0.5, max: 1.0, role: 'SE' }
};

// 初期化
window.onload = function() {
    initializeRoleSettings();
    initializeCoefficients();
    loadFromStorage();
    loadCsv();
    setupEventListeners();
    addCompetitor(); // 初期競合を1つ追加
    updateTimestamp();
};

function initializeCoefficients() {
    if (!localStorage.getItem('estimateToolCoefficients')) {
        localStorage.setItem('estimateToolCoefficients', JSON.stringify(defaultCoefficients));
    }
}

function setupEventListeners() {
    document.querySelectorAll('input, select, textarea').forEach(el => {
        el.addEventListener('change', saveToStorage);
    });

    document.getElementById('priceSlider').addEventListener('input', updateSliderResults);

    document.querySelectorAll('.collapsible').forEach(el => {
        el.addEventListener('click', function() {
            this.classList.toggle('collapsed');
            const content = this.nextElementSibling;
            content.classList.toggle('hidden');
        });
    });
}

// 競合追加
function addCompetitor() {
    const container = document.getElementById('competitorsContainer');
    const id = competitorIdCounter++;
    
    const row = document.createElement('div');
    row.className = 'competitor-row';
    row.id = `competitor-${id}`;
    row.innerHTML = `
        <div class="competitor-header">
            <div class="competitor-number">${id}</div>
            <strong>競合${id}</strong>
            <button class="remove-competitor" onclick="removeCompetitor(${id})">削除</button>
        </div>
        <div class="form-group">
            <label>競合タイプ</label>
            <select id="competitorType${id}">
                <option value="SIer大手">SIer大手</option>
                <option value="SIer中堅" selected>SIer中堅</option>
                <option value="Web系">Web系</option>
                <option value="ニッチベンダー">ニッチベンダー</option>
            </select>
        </div>
    `;
    
    container.appendChild(row);
}

function removeCompetitor(id) {
    const el = document.getElementById(`competitor-${id}`);
    if (el) el.remove();
}

// CSV関連
function loadCsvFile() {
    document.getElementById('csvFile').click();
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('csvInput').value = e.target.result;
        showCsvPreview(e.target.result);
        saveCsv();
        showCsvStatus('✓ CSVファイルを読み込みました', 'success');
    };
    reader.readAsText(file);
}

function showCsvPreview(csvText) {
    const lines = csvText.trim().split('\n');
    const preview = lines.slice(0, 6).join('\n');
    document.getElementById('csvPreviewContent').textContent = preview;
    document.getElementById('csvPreview').classList.add('show');
}

function saveCsv() {
    const csv = document.getElementById('csvInput').value;
    if (csv.trim()) {
        localStorage.setItem('estimateToolCsv', csv);
        showCsvStatus('✓ CSVを保存しました', 'success');
    }
}

function loadCsv() {
    const saved = localStorage.getItem('estimateToolCsv');
    if (saved) {
        document.getElementById('csvInput').value = saved;
        showCsvPreview(saved);
    }
}

function showCsvStatus(message, type) {
    const status = document.getElementById('csvStatus');
    status.textContent = message;
    status.className = 'status-message ' + type;
    setTimeout(() => {
        status.style.display = 'none';
    }, 3000);
}

// ストレージ保存/復元
function saveToStorage() {
    const data = {
        screenLv1: document.getElementById('screenLv1').value,
        screenLv2: document.getElementById('screenLv2').value,
        screenLv3: document.getElementById('screenLv3').value,
        screenLv4: document.getElementById('screenLv4').value,
        screenLv5: document.getElementById('screenLv5').value,
        ifCount: document.getElementById('ifCount').value,
        reportCount: document.getElementById('reportCount').value,
        batchCount: document.getElementById('batchCount').value,
        migrationSize: document.getElementById('migrationSize').value,
        authComplexity: document.getElementById('authComplexity').value,
        performance: document.getElementById('performance').checked,
        securityReview: document.getElementById('securityReview').checked,
        auditTrace: document.getElementById('auditTrace').checked,
        reqClarity: document.getElementById('reqClarity').value,
        industry: document.getElementById('industry').value,
        months: document.getElementById('months').value,
        pmCost: document.getElementById('pmCost').value,
        plCost: document.getElementById('plCost').value,
        seCost: document.getElementById('seCost').value,
        pgCost: document.getElementById('pgCost').value,
        pmMgmtRatio: document.getElementById('pmMgmtRatio').value,
        plMgmtRatio: document.getElementById('plMgmtRatio').value,
        requirementMemo: document.getElementById('requirementMemo').value
    };
    localStorage.setItem('estimateToolData', JSON.stringify(data));
}

function loadFromStorage() {
    const saved = localStorage.getItem('estimateToolData');
    if (!saved) return;
    
    const data = JSON.parse(saved);
    Object.keys(data).forEach(key => {
        const el = document.getElementById(key);
        if (!el) return;
        
        if (el.type === 'checkbox') {
            el.checked = data[key];
        } else {
            el.value = data[key];
        }
    });
}

// メイン計算
function calculate() {
    document.getElementById('loadingIndicator').classList.add('show');
    
    setTimeout(() => {
        performCalculation();
        document.getElementById('loadingIndicator').classList.remove('show');
    }, 500);
}

function performCalculation() {
    const coeff = getCurrentCoefficients();
    const reqClarity = parseInt(document.getElementById('reqClarity').value);
    
    // 役割別工数集計
    let sePm = 0, pgPm = 0;
    
    // 画面
    ['lv1', 'lv2', 'lv3', 'lv4', 'lv5'].forEach(lv => {
        const count = parseInt(document.getElementById(`screen${lv.charAt(0).toUpperCase() + lv.slice(1)}`).value) || 0;
        const pm = count * coeff.screen[lv].typical;
        if (coeff.screen[lv].role === 'SE') {
            sePm += pm;
        } else {
            pgPm += pm;
        }
    });
    
    // 連携・出力
    const ifCount = parseInt(document.getElementById('ifCount').value) || 0;
    const reportCount = parseInt(document.getElementById('reportCount').value) || 0;
    const batchCount = parseInt(document.getElementById('batchCount').value) || 0;
    
    if (coeff.if.role === 'SE') sePm += ifCount * coeff.if.typical;
    else pgPm += ifCount * coeff.if.typical;
    
    if (coeff.report.role === 'SE') sePm += reportCount * coeff.report.typical;
    else pgPm += reportCount * coeff.report.typical;
    
    if (coeff.batch.role === 'SE') sePm += batchCount * coeff.batch.typical;
    else pgPm += batchCount * coeff.batch.typical;
    
    // 移行
    const migration = document.getElementById('migrationSize').value;
    if (migration !== 'none') {
        if (coeff.migration[migration].role === 'SE') {
            sePm += coeff.migration[migration].typical;
        } else {
            pgPm += coeff.migration[migration].typical;
        }
    }
    
    // 追加要件
    const authComplex = document.getElementById('authComplexity').value === 'complex';
    const performance = document.getElementById('performance').checked;
    const security = document.getElementById('securityReview').checked;
    const audit = document.getElementById('auditTrace').checked;
    
    if (authComplex) {
        if (coeff.auth.role === 'SE') sePm += coeff.auth.typical;
        else pgPm += coeff.auth.typical;
    }
    if (performance) {
        if (coeff.performance.role === 'SE') sePm += coeff.performance.typical;
        else pgPm += coeff.performance.typical;
    }
    if (security) {
        if (coeff.security.role === 'SE') sePm += coeff.security.typical;
        else pgPm += coeff.security.typical;
    }
    if (audit) {
        if (coeff.audit.role === 'SE') sePm += coeff.audit.typical;
        else pgPm += coeff.audit.typical;
    }
    
    // 開発工数合計
    const devPm = sePm + pgPm;
    
    // PM・PL工数
    const pmRatio = parseFloat(document.getElementById('pmMgmtRatio').value) / 100;
    const plRatio = parseFloat(document.getElementById('plMgmtRatio').value) / 100;
    const pmPm = devPm * pmRatio;
    const plPm = devPm * plRatio;
    
    // 合計工数
    const totalPm = devPm + pmPm + plPm;
    
    // 原価計算
    const pmCost = parseFloat(document.getElementById('pmCost').value);
    const plCost = parseFloat(document.getElementById('plCost').value);
    const seCost = parseFloat(document.getElementById('seCost').value);
    const pgCost = parseFloat(document.getElementById('pgCost').value);
    
    const estimatedCost = pmPm * pmCost + plPm * plCost + sePm * seCost + pgPm * pgCost;
    
    // データ保存
    calculatedData.devPm = devPm;
    calculatedData.pmPm = pmPm;
    calculatedData.plPm = plPm;
    calculatedData.totalPm = totalPm;
    calculatedData.estimatedCost = estimatedCost;
    calculatedData.roleBreakdown = {
        PM: { pm: pmPm, cost: pmPm * pmCost },
        PL: { pm: plPm, cost: plPm * plCost },
        SE: { pm: sePm, cost: sePm * seCost },
        PG: { pm: pgPm, cost: pgPm * pgCost }
    };
    
    // 表示
    document.getElementById('devPm').textContent = devPm.toFixed(1) + ' 人月';
    document.getElementById('pmPm').textContent = pmPm.toFixed(1) + ' 人月';
    document.getElementById('plPm').textContent = plPm.toFixed(1) + ' 人月';
    document.getElementById('totalPm').textContent = totalPm.toFixed(1) + ' 人月';
    document.getElementById('estimatedCost').textContent = formatCurrency(estimatedCost);
    
    // 役割別内訳
    const breakdown = document.getElementById('roleBreakdown');
    breakdown.style.display = 'block';
    document.getElementById('roleBreakdownContent').innerHTML = `
        PM: ${pmPm.toFixed(1)}人月 (${formatCurrency(pmPm * pmCost)})<br>
        PL: ${plPm.toFixed(1)}人月 (${formatCurrency(plPm * plCost)})<br>
        SE: ${sePm.toFixed(1)}人月 (${formatCurrency(sePm * seCost)})<br>
        PG: ${pgPm.toFixed(1)}人月 (${formatCurrency(pgPm * pgCost)})
    `;
    
    // 競合分析
    analyzeCompetitors();
    
    // スライダー設定
    const slider = document.getElementById('priceSlider');
    slider.min = Math.floor(estimatedCost * 0.8);
    slider.max = Math.ceil(estimatedCost * 3);
    slider.value = Math.floor(estimatedCost * 1.3);
    
    // 最適価格計算
    findOptimalPrice();
    
    // サマリ生成
    generateSummary();
    
    updateTimestamp();
}

function analyzeCompetitors() {
    const csvText = document.getElementById('csvInput').value.trim();
    if (!csvText) {
        document.getElementById('winLineP50').textContent = 'CSV未入力';
        document.getElementById('winLineP70').textContent = 'CSV未入力';
        return;
    }

    const lines = csvText.split('\n').filter(l => l.trim());
    const cases = [];
    
    for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        if (cols.length < 8) continue;
        
        const ourPrice = parseFloat(cols[5]);
        const priceDiff = parseFloat(cols[6]);
        if (isNaN(ourPrice) || isNaN(priceDiff)) continue;
        
        const competitorPrice = ourPrice - priceDiff;
        const ratio = competitorPrice / ourPrice;

        cases.push({
            id: cols[0],
            industry: cols[1],
            months: parseFloat(cols[2]),
            competitorType: cols[3],
            competitorCount: parseInt(cols[4]),
            ratio: ratio,
            result: cols[7].toLowerCase()
        });
    }

    if (cases.length === 0) return;

    const ratios = cases.map(c => c.ratio).sort((a, b) => a - b);
    calculatedData.ratios = ratios;

    function percentile(arr, p) {
        if (arr.length === 0) return 0;
        const index = (arr.length - 1) * p;
        const lower = Math.floor(index);
        const upper = Math.ceil(index);
        const weight = index - lower;
        return arr[lower] * (1 - weight) + arr[upper] * weight;
    }

    const p50 = percentile(ratios, 0.50);
    const p70 = percentile(ratios, 0.70);

    const basePrice = calculatedData.estimatedCost * 1.3;
    const winP50 = basePrice * p50;
    const winP70 = basePrice * p70;

    document.getElementById('winLineP50').textContent = formatCurrency(winP50);
    document.getElementById('winLineP70').textContent = formatCurrency(winP70);
}

function updateSliderResults() {
    const price = parseFloat(document.getElementById('priceSlider').value);
    document.getElementById('sliderValue').textContent = formatCurrency(price);

    if (calculatedData.ratios.length === 0) return;

    const ratios = calculatedData.ratios;
    const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    const variance = ratios.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / ratios.length;
    const std = Math.sqrt(variance);

    const basePrice = calculatedData.estimatedCost * 1.3;
    const targetRatio = price / basePrice;
    const winRate = normalCDF(targetRatio, mean, std);

    const grossProfit = price - calculatedData.estimatedCost;

    document.getElementById('winRate').textContent = (winRate * 100).toFixed(1) + '%';
    document.getElementById('winRateProgress').style.width = (winRate * 100) + '%';
    document.getElementById('grossProfit').textContent = formatCurrency(grossProfit);
}

function normalCDF(x, mean, std) {
    if (std === 0) return x >= mean ? 1 : 0;
    const z = (x - mean) / std;
    return 0.5 * (1 + erf(z / Math.sqrt(2)));
}

function erf(x) {
    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);
    const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
    const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return sign * y;
}

function findOptimalPrice() {
    if (calculatedData.ratios.length === 0) {
        document.getElementById('recommendedPrice').textContent = '過去案件データ不足';
        return;
    }

    const slider = document.getElementById('priceSlider');
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const step = (max - min) / 200;

    let maxExpectedProfit = -Infinity;
    let optimalPrice = min;

    for (let price = min; price <= max; price += step) {
        const ratios = calculatedData.ratios;
        const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
        const variance = ratios.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / ratios.length;
        const std = Math.sqrt(variance);

        const basePrice = calculatedData.estimatedCost * 1.3;
        const targetRatio = price / basePrice;
        const winRate = normalCDF(targetRatio, mean, std);
        const grossProfit = price - calculatedData.estimatedCost;
        const expectedProfit = winRate * grossProfit;

        if (expectedProfit > maxExpectedProfit) {
            maxExpectedProfit = expectedProfit;
            optimalPrice = price;
        }
    }

    document.getElementById('recommendedPrice').textContent = formatCurrency(optimalPrice);
    slider.value = optimalPrice;
    updateSliderResults();
}

function generateSummary() {
    const timestamp = new Date().toLocaleString('ja-JP');
    const summary = `■ 見積サマリ（${timestamp}）

■ 工数内訳
開発工数（SE+PG）: ${calculatedData.devPm.toFixed(1)}人月
PM工数: ${calculatedData.pmPm.toFixed(1)}人月
PL工数: ${calculatedData.plPm.toFixed(1)}人月
合計工数: ${calculatedData.totalPm.toFixed(1)}人月

■ 原価
${formatCurrency(calculatedData.estimatedCost)}

■ 勝ちライン
P50: ${document.getElementById('winLineP50').textContent}
P70: ${document.getElementById('winLineP70').textContent}

■ 推奨価格
${document.getElementById('recommendedPrice').textContent}

■ 案件条件
業種: ${document.getElementById('industry').value}
期間: ${document.getElementById('months').value}ヶ月`;

    document.getElementById('copySummary').textContent = summary;
}

function copySummary() {
    const text = document.getElementById('copySummary').textContent;
    navigator.clipboard.writeText(text).then(() => {
        alert('サマリをコピーしました');
    });
}

function getCurrentCoefficients() {
    const saved = localStorage.getItem('estimateToolCoefficients');
    return saved ? JSON.parse(saved) : defaultCoefficients;
}

    document.getElementById('dataTimestamp').textContent = `最終更新: ${now.toLocaleString('ja-JP')}`;
}

function formatCurrency(value) {
    return '¥' + Math.round(value).toLocaleString('ja-JP');
}                                                                                    // 係数編集モーダルの機能

function openCoeffModal() {
    const modal = document.getElementById('coeffModal');
    modal.style.display = 'block';
    loadCoefficientsToModal();
}

function closeCoeffModal() {
    const modal = document.getElementById('coeffModal');
    modal.style.display = 'none';
}

function loadCoefficientsToModal() {
    const coeff = getCurrentCoefficients();
    
    // 画面係数（Lv1～Lv5）
    for (let i = 1; i <= 5; i++) {
        const key = `lv${i}`;
        document.getElementById(`screen_${key}_min`).value = coeff.screen[key].min;
        document.getElementById(`screen_${key}_typical`).value = coeff.screen[key].typical;
        document.getElementById(`screen_${key}_max`).value = coeff.screen[key].max;
        document.getElementById(`screen_${key}_role`).value = coeff.screen[key].role;
    }
    
    // 外部IF
    document.getElementById('if_min').value = coeff.if.min;
    document.getElementById('if_typical').value = coeff.if.typical;
    document.getElementById('if_max').value = coeff.if.max;
    document.getElementById('if_role').value = coeff.if.role;
    
    // 帳票
    document.getElementById('report_min').value = coeff.report.min;
    document.getElementById('report_typical').value = coeff.report.typical;
    document.getElementById('report_max').value = coeff.report.max;
    document.getElementById('report_role').value = coeff.report.role;
    
    // バッチ
    document.getElementById('batch_min').value = coeff.batch.min;
    document.getElementById('batch_typical').value = coeff.batch.typical;
    document.getElementById('batch_max').value = coeff.batch.max;
    document.getElementById('batch_role').value = coeff.batch.role;
    
    // 移行（小・中・大）
    ['small', 'medium', 'large'].forEach(size => {
        document.getElementById(`migration_${size}_min`).value = coeff.migration[size].min;
        document.getElementById(`migration_${size}_typical`).value = coeff.migration[size].typical;
        document.getElementById(`migration_${size}_max`).value = coeff.migration[size].max;
        document.getElementById(`migration_${size}_role`).value = coeff.migration[size].role;
    });
    
    // 追加要件
    ['auth', 'performance', 'security', 'audit'].forEach(key => {
        document.getElementById(`${key}_min`).value = coeff[key].min;
        document.getElementById(`${key}_typical`).value = coeff[key].typical;
        document.getElementById(`${key}_max`).value = coeff[key].max;
        document.getElementById(`${key}_role`).value = coeff[key].role;
    });
}

function saveCoefficients() {
    const coeff = {
        screen: {},
        if: {},
        report: {},
        batch: {},
        migration: {},
        auth: {},
        performance: {},
        security: {},
        audit: {}
    };
    
    // 画面係数
    for (let i = 1; i <= 5; i++) {
        const key = `lv${i}`;
        coeff.screen[key] = {
            min: parseFloat(document.getElementById(`screen_${key}_min`).value),
            typical: parseFloat(document.getElementById(`screen_${key}_typical`).value),
            max: parseFloat(document.getElementById(`screen_${key}_max`).value),
            role: document.getElementById(`screen_${key}_role`).value
        };
    }
    
    // 外部IF
    coeff.if = {
        min: parseFloat(document.getElementById('if_min').value),
        typical: parseFloat(document.getElementById('if_typical').value),
        max: parseFloat(document.getElementById('if_max').value),
        role: document.getElementById('if_role').value
    };
    
    // 帳票
    coeff.report = {
        min: parseFloat(document.getElementById('report_min').value),
        typical: parseFloat(document.getElementById('report_typical').value),
        max: parseFloat(document.getElementById('report_max').value),
        role: document.getElementById('report_role').value
    };
    
    // バッチ
    coeff.batch = {
        min: parseFloat(document.getElementById('batch_min').value),
        typical: parseFloat(document.getElementById('batch_typical').value),
        max: parseFloat(document.getElementById('batch_max').value),
        role: document.getElementById('batch_role').value
    };
    
    // 移行
    ['small', 'medium', 'large'].forEach(size => {
        coeff.migration[size] = {
            min: parseFloat(document.getElementById(`migration_${size}_min`).value),
            typical: parseFloat(document.getElementById(`migration_${size}_typical`).value),
            max: parseFloat(document.getElementById(`migration_${size}_max`).value),
            role: document.getElementById(`migration_${size}_role`).value
        };
    });
    
    // 追加要件
    ['auth', 'performance', 'security', 'audit'].forEach(key => {
        coeff[key] = {
            min: parseFloat(document.getElementById(`${key}_min`).value),
            typical: parseFloat(document.getElementById(`${key}_typical`).value),
            max: parseFloat(document.getElementById(`${key}_max`).value),
            role: document.getElementById(`${key}_role`).value
        };
    });
    
    // ローカルストレージに保存
    localStorage.setItem('estimateToolCoefficients', JSON.stringify(coeff));
    
    // モーダルを閉じる
    closeCoeffModal();
    
    // 再計算
    doEstimate();
    
    alert('係数を保存しました！');
}

function resetCoefficients() {
    if (confirm('デフォルト値にリセットしますか？')) {
        localStorage.setItem('estimateToolCoefficients', JSON.stringify(defaultCoefficients));
        loadCoefficientsToModal();
        alert('デフォルト値に戻しました');
    }
}

// モーダル外クリックで閉じる
window.onclick = function(event) {
    const modal = document.getElementById('coeffModal');
    if (event.target === modal) {
        closeCoeffModal();
    }
}
// プロンプト生成関数

function generatePromptA() {
    const memo = document.getElementById('requirementMemo').value;
    const prompt = `# 指示
以下の要件メモから、見積もりに必要な入力値を推定し、JSON形式で返してください。

# 要件メモ
${memo || '（未入力）'}

# 出力形式（JSON）
{
  "lv1Screens": 数値,
  "lv2Screens": 数値,
  "lv3Screens": 数値,
  "lv4Screens": 数値,
  "lv5Screens": 数値,
  "ifCount": 数値,
  "reportCount": 数値,
  "batchCount": 数値,
  "migrationSize": "none/small/medium/large",
  "authComplexity": "simple/complex",
  "performance": true/false,
  "securityReview": true/false,
  "auditTrace": true/false,
  "reqClarity": 1〜5
}

# 推定根拠も簡潔に記載してください。`;

    document.getElementById('promptOutput').value = prompt;
}

function generatePromptB() {
    const lv1 = document.getElementById('lv1Screens')?.value || 0;
    const lv2 = document.getElementById('lv2Screens')?.value || 0;
    const lv3 = document.getElementById('lv3Screens')?.value || 0;
    const lv4 = document.getElementById('lv4Screens')?.value || 0;
    const lv5 = document.getElementById('lv5Screens')?.value || 0;
    
    const prompt = `# 指示
以下の相場人月推定結果と係数をレビューし、妥当性を評価してください。

# 入力条件
- Lv1画面（超簡単）: ${lv1}枚
- Lv2画面（簡単）: ${lv2}枚
- Lv3画面（標準）: ${lv3}枚
- Lv4画面（複雑）: ${lv4}枚
- Lv5画面（超複雑）: ${lv5}枚
- 外部IF: ${document.getElementById('ifCount').value}本
- 帳票: ${document.getElementById('reportCount').value}本
- バッチ: ${document.getElementById('batchCount').value}本
- 移行規模: ${document.getElementById('migrationSize').value}
- 権限複雑度: ${document.getElementById('authComplexity').value}
- 性能要件: ${document.getElementById('performance')?.checked || false}
- セキュリティ審査: ${document.getElementById('securityReview')?.checked || false}
- 監査ログ: ${document.getElementById('auditTrace')?.checked || false}
- 要件確度: ${document.getElementById('reqClarity').value}

# 推定結果
- 開発工数: ${calculatedData.devPm.toFixed(1)}人月
- PM工数: ${calculatedData.pmPm.toFixed(1)}人月
- PL工数: ${calculatedData.plPm.toFixed(1)}人月
- 合計工数: ${calculatedData.totalPm.toFixed(1)}人月
- 推定原価: ${formatCurrency(calculatedData.estimatedCost)}

# レビュー観点
1. 工数推定の妥当性（過小/過大見積もりのリスク）
2. 見落としている要素がないか
3. 係数の適切性
4. リスク要因と対策`;

    document.getElementById('promptOutput').value = prompt;
}

function generatePromptC() {
    const lv1 = document.getElementById('lv1Screens')?.value || 0;
    const lv2 = document.getElementById('lv2Screens')?.value || 0;
    const lv3 = document.getElementById('lv3Screens')?.value || 0;
    const lv4 = document.getElementById('lv4Screens')?.value || 0;
    const lv5 = document.getElementById('lv5Screens')?.value || 0;
    
    const prompt = `# 見積サマリ（上長報告用）

## 案件概要
- 業種: ${document.getElementById('industry').value}
- 期間: ${document.getElementById('months').value}ヶ月
- 競合: 複数社（詳細は競合リスト参照）

## 工数推定
- 開発工数: ${calculatedData.devPm.toFixed(1)}人月
- PM工数: ${calculatedData.pmPm.toFixed(1)}人月
- PL工数: ${calculatedData.plPm.toFixed(1)}人月
- 合計工数: ${calculatedData.totalPm.toFixed(1)}人月

## 原価・価格
- 推定原価: ${formatCurrency(calculatedData.estimatedCost)}
- 推奨価格: ${document.getElementById('recommendedPrice')?.textContent || '-'}
- 勝ちラインP50: ${document.getElementById('winLineP50')?.textContent || '-'}
- 勝ちラインP70: ${document.getElementById('winLineP70')?.textContent || '-'}

## 主要スコープ
- 画面: Lv1(${lv1}) + Lv2(${lv2}) + Lv3(${lv3}) + Lv4(${lv4}) + Lv5(${lv5}) = 合計${parseInt(lv1)+parseInt(lv2)+parseInt(lv3)+parseInt(lv4)+parseInt(lv5)}枚
- 外部IF: ${document.getElementById('ifCount').value}本
- 帳票: ${document.getElementById('reportCount').value}本
- 移行: ${document.getElementById('migrationSize').value}

## 留意事項
- 要件確度: ${document.getElementById('reqClarity').value}/5
${document.getElementById('requirementMemo')?.value ? '\n## 備考\n' + document.getElementById('requirementMemo').value : ''}

---
以上のサマリをもとに、受注可否の判断をお願いします。`;

    document.getElementById('promptOutput').value = prompt;
}

function copyPrompt() {
    const text = document.getElementById('promptOutput').value;
    if (!text) {
        alert('プロンプトが生成されていません');
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        alert('プロンプトをコピーしました！');
    }).catch(() => {
        alert('コピーに失敗しました');
    });
}
// 役割別設定の更新

function updateRoleSettings() {
    const pmDevRatio = parseFloat(document.getElementById('pmDevRatio').value) || 0;
    const plDevRatio = parseFloat(document.getElementById('plDevRatio').value) || 0;
    const seDevRatio = parseFloat(document.getElementById('seDevRatio').value) || 0;
    const pgDevRatio = parseFloat(document.getElementById('pgDevRatio').value) || 0;
    
    const total = pmDevRatio + plDevRatio + seDevRatio + pgDevRatio;
    document.getElementById('totalDevRatio').textContent = total.toFixed(0) + '%';
    
    // 警告表示
    const warning = document.getElementById('ratioWarning');
    if (Math.abs(total - 100) > 0.1) {
        warning.style.display = 'block';
        warning.style.background = '#fff3cd';
        warning.style.borderColor = '#ffc107';
    } else {
        warning.style.display = 'block';
        warning.style.background = '#d4edda';
        warning.style.borderColor = '#28a745';
        warning.innerHTML = '✅ 作業比率の合計が100%です';
    }
    
    // 加重平均単価を計算
    const pmCost = parseFloat(document.getElementById('pmCost').value) || 0;
    const plCost = parseFloat(document.getElementById('plCost').value) || 0;
    const seCost = parseFloat(document.getElementById('seCost').value) || 0;
    const pgCost = parseFloat(document.getElementById('pgCost').value) || 0;
    
    if (total > 0) {
        const avgCost = (pmCost * pmDevRatio + plCost * plDevRatio + seCost * seDevRatio + pgCost * pgDevRatio) / total;
        document.getElementById('avgCost').textContent = formatCurrency(avgCost);
    }
    
    // 自動保存
    saveToStorage();
}

// 初期化時に役割設定を読み込む
function initializeRoleSettings() {
    updateRoleSettings();
}
