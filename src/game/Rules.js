/**
 * قوانين 8-Ball — دالة نقية (بدون DOM ولا THREE) حتى تنختبر بسهولة.
 *
 * shot = {
 *   firstContact: { group } | null,   // أول كرة لمستها البيضاء
 *   pocketed: [ball],                 // كل الكرات الساقطة (بما فيها البيضاء)
 *   railAfterContact: bool,           // أي كرة لمست الحاجز بعد أول احتكاك
 *   railObjectCount: number,          // عدد الكرات (غير البيضاء) التي لمست الحاجز
 *   jumpedObjects: [ball],            // كرات خرجت من الطاولة
 *   cueJumped: bool                   // البيضاء خرجت من الطاولة
 * }
 */

export const FOUL_TEXT = {
    scratch:       'سقطت الكرة البيضاء بالحفرة',
    noContact:     'البيضاء لم تلمس أي كرة',
    wrongBall:     'لمست كرة الخصم أولاً',
    eightTooEarly: 'لمست الكرة السوداء قبل أن تنهي كراتك',
    eightFirstOpen:'لمست الكرة السوداء أولاً',
    mustHitEight:  'كان يجب أن تلمس الكرة السوداء أولاً',
    noRail:        'لا كرة سقطت ولا كرة لمست الحاجز بعد الاصطدام',
    illegalBreak:  'كسر غير قانوني (لازم تسقط كرة أو توصّل ٤ كرات للحاجز)',
    jumped:        'كرة خرجت خارج الطاولة',
};

export function evaluateShot({ shooterGroup, tableOpen, isBreak, ownRemainingBefore, shot }) {
    const pocketedObj = shot.pocketed.filter(b => !b.isCueBall);
    const cueLost     = shot.pocketed.some(b => b.isCueBall) || !!shot.cueJumped;
    const eightIn     = pocketedObj.some(b => b.number === 8);
    const targetingEight = !tableOpen && !!shooterGroup && ownRemainingBefore === 0;

    const fouls = [];

    if (cueLost) fouls.push('scratch');

    if (!shot.firstContact) {
        fouls.push('noContact');
    } else {
        if (!isBreak) {
            const g = shot.firstContact.group;
            if (tableOpen) {
                if (g === 'eight') fouls.push('eightFirstOpen');
            } else if (targetingEight) {
                if (g !== 'eight') fouls.push('mustHitEight');
            } else {
                if (g === 'eight')            fouls.push('eightTooEarly');
                else if (g !== shooterGroup)  fouls.push('wrongBall');
            }
        }

        if (isBreak) {
            if (!(pocketedObj.length > 0 || shot.railObjectCount >= 4)) fouls.push('illegalBreak');
        } else if (!(pocketedObj.length > 0 || shot.railAfterContact)) {
            fouls.push('noRail');
        }
    }

    if (shot.jumpedObjects && shot.jumpedObjects.length) fouls.push('jumped');

    // ---------- الكرة السوداء ----------
    let gameOver = null;
    let respotEight = false;

    if (eightIn) {
        if (isBreak) {
            respotEight = true;                       // على الكسر: تُعاد للمكان ولا أحد يخسر
        } else if (targetingEight && fouls.length === 0) {
            gameOver = { winner: 'shooter', reason: 'eightLegal' };
        } else {
            gameOver = {
                winner: 'opponent',
                reason: targetingEight ? 'eightWithFoul' : 'eightEarly'
            };
        }
    }

    // ---------- تحديد المجموعات ----------
    let assignGroup = null;
    if (!gameOver && !isBreak && tableOpen && fouls.length === 0) {
        const groups = new Set(pocketedObj.filter(b => b.number !== 8).map(b => b.group));
        if (groups.size === 1) assignGroup = [...groups][0];
    }

    // ---------- هل يكمل اللاعب دوره؟ ----------
    let continueTurn = false;
    if (!gameOver && fouls.length === 0) {
        if (isBreak)            continueTurn = pocketedObj.length > 0;
        else if (assignGroup)   continueTurn = true;
        else if (tableOpen)     continueTurn = pocketedObj.length > 0;
        else                    continueTurn = pocketedObj.some(b => b.group === shooterGroup);
    }

    return {
        fouls,
        foulTexts: fouls.map(f => FOUL_TEXT[f]),
        pocketedObj,
        eightIn,
        respotEight,
        gameOver,
        assignGroup,
        continueTurn,
        ballInHand: fouls.length > 0 && !gameOver
    };
}
