import * as THREE from 'three';
import { BilliardsScene }  from './scene/Scene.js';
import { BilliardsTable }  from './scene/table/Table.js';
import { BallManager }     from './balls/BallManager.js';
import { PhysicsEngine }   from './physics/PhysicsEngine.js';
import { CueController }   from './ui/CueController.js';
import { UIManager }       from './ui/UIManager.js';
import { GameManager }     from './game/GameManager.js';
import { Environment }     from './scene/Environment.js';

class BilliardsGame {
    constructor() {
        this.scene         = new BilliardsScene();
        this.environment   = new Environment(this.scene.getScene());
        this.table         = new BilliardsTable(this.scene.getScene());
        this.ballManager   = new BallManager(this.scene.getScene());
        this.ballManager.pockets = this.table.getPockets();

        const physicsConstants = this.ballManager.getPhysicsConstants();

        this.physicsEngine = new PhysicsEngine(
            this.ballManager,
            this.table.getTableDimensions(),
            physicsConstants
        );

        const woodMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 0.3 });
        this.cueController = new CueController(
            this.scene.getScene(),
            this.ballManager,
            woodMat
        );

        this.uiManager = new UIManager(
            this.scene.getScene(),
            this.ballManager,
            this.cueController,
            this.table.getTableDimensions()
        );

        // نظام القوانين واللاعبين والنتائج
        this.gameManager = new GameManager({
            ballManager:   this.ballManager,
            cueController: this.cueController,
            physicsEngine: this.physicsEngine,
            camera:        this.scene.getCamera(),
            renderer:      this.scene.getRenderer()
        });

        // خط التصويب يلوّن الكرة المستهدفة بالأحمر إذا لمسها = خطأ
        this.uiManager.aimGuide.isLegalTarget = (ball) => this.gameManager.isLegalTarget(ball);

        window.addEventListener('resize', () => this.scene.handleResize());
        this.animate();
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.physicsEngine.update();
        this.gameManager.update();
        this.cueController.update();
        this.uiManager.update();
        this.environment.update(performance.now() / 1000, this.scene.getCamera());
        this.scene.getControls().update();
        this.scene.render();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new BilliardsGame();
});
