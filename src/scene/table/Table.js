import * as THREE from 'three';

// خط الكسر (Head String): الكسر والبيضاء لازم تكون خلفه (جهة اليمين)
export const HEAD_STRING_X = 1.0;
// نقطة القدم (Foot Spot): رأس المثلث
export const FOOT_SPOT_X = -0.8;

export class BilliardsTable {
    constructor(scene) {
        this.scene = scene;
        this.pockets = [];
        this.tableW = 4.8;
        this.tableL = 2.65;
        
        // الأرضية صارت من Environment
        this.initTableBody();
        this.initCloth();
        this.initPockets();
        this.initRails();
    }
    
    initFloor() {
        const floorGeo = new THREE.PlaneGeometry(30, 30);
        const floorMat = new THREE.MeshStandardMaterial({ 
            color: 0x1a1410,
            roughness: 0.8,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.2;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }
    
    initTableBody() {
        const woodMat = new THREE.MeshPhysicalMaterial({
            color: 0x3d2817,
            roughness: 0.4,
            metalness: 0.05,
            clearcoat: 0.8,
            clearcoatRoughness: 0.2
        });
        
        const legPos = [[-2.0, 1.1], [2.0, 1.1], [-2.0, -1.1], [2.0, -1.1]];
        legPos.forEach(pos => {
            const leg = new THREE.Mesh(
                new THREE.CylinderGeometry(0.22, 0.28, 1.5, 16),
                woodMat
            );
            leg.position.set(pos[0], -0.45, pos[1]);
            leg.castShadow = true;
            leg.receiveShadow = true;
            this.scene.add(leg);
            
            const legBase = new THREE.Mesh(
                new THREE.CylinderGeometry(0.32, 0.35, 0.1, 16),
                woodMat
            );
            legBase.position.set(pos[0], -1.15, pos[1]);
            legBase.castShadow = true;
            legBase.receiveShadow = true;
            this.scene.add(legBase);
        });
        
        const tableBody = new THREE.Mesh(
            new THREE.BoxGeometry(this.tableW + 0.3, 0.4, this.tableL + 0.3),
            woodMat
        );
        tableBody.position.y = 0.4;
        tableBody.castShadow = true;
        tableBody.receiveShadow = true;
        this.scene.add(tableBody);
        
        const frameMat = new THREE.MeshPhysicalMaterial({
            color: 0x2a1810,
            roughness: 0.5,
            metalness: 0.02,
            clearcoat: 0.6,
            clearcoatRoughness: 0.3
        });
        
        const frameTop = new THREE.Mesh(
            new THREE.BoxGeometry(this.tableW + 0.4, 0.08, 0.15),
            frameMat
        );
        frameTop.position.set(0, 0.82, this.tableL / 2 + 0.15);
        frameTop.castShadow = true;
        this.scene.add(frameTop);
        
        const frameBottom = new THREE.Mesh(
            new THREE.BoxGeometry(this.tableW + 0.4, 0.08, 0.15),
            frameMat
        );
        frameBottom.position.set(0, 0.82, -this.tableL / 2 - 0.15);
        frameBottom.castShadow = true;
        this.scene.add(frameBottom);
        
        const frameLeft = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.08, this.tableL + 0.3),
            frameMat
        );
        frameLeft.position.set(-this.tableW / 2 - 0.15, 0.82, 0);
        frameLeft.castShadow = true;
        this.scene.add(frameLeft);
        
        const frameRight = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.08, this.tableL + 0.3),
            frameMat
        );
        frameRight.position.set(this.tableW / 2 + 0.15, 0.82, 0);
        frameRight.castShadow = true;
        this.scene.add(frameRight);
    }
    
    initCloth() {
        const clothMat = new THREE.MeshStandardMaterial({
            color: 0x0d5a2d,
            roughness: 0.95,
            metalness: 0.0,
            map: this.createClothTexture()
        });
        
        const cloth = new THREE.Mesh(
            new THREE.BoxGeometry(this.tableW - 0.2, 0.06, this.tableL - 0.2),
            clothMat
        );
        cloth.position.y = 0.61;
        cloth.receiveShadow = true;
        this.scene.add(cloth);

        this.initMarkings();
    }

    /** خط الكسر الأبيض + نقطة الكسر + نقطة القدم (متل الطاولات الحقيقية) */
    initMarkings() {
        const clothTop = 0.61 + 0.03 + 0.0015;      // فوق القماش بقليل لتفادي التداخل
        const markMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });

        // الخط: يمتد بعرض الطاولة بين الحاجزين
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 2.3), markMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(HEAD_STRING_X, clothTop, 0);
        this.scene.add(line);

        // نقطة الكسر (Head Spot) على الخط، ونقطة القدم (Foot Spot)
        [HEAD_STRING_X, FOOT_SPOT_X].forEach(x => {
            const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), markMat);
            dot.rotation.x = -Math.PI / 2;
            dot.position.set(x, clothTop + 0.0005, 0);
            this.scene.add(dot);
        });
    }
    
    createClothTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#0d5a2d';
        ctx.fillRect(0, 0, 256, 256);
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        for (let i = 0; i < 1000; i++) {
            const x = Math.random() * 256;
            const y = Math.random() * 256;
            ctx.fillRect(x, y, 1, 1);
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        return texture;
    }
    
    initPockets() {
        const goldMat = new THREE.MeshPhysicalMaterial({
            color: 0xd4af37,
            metalness: 0.95,
            roughness: 0.15,
            clearcoat: 0.9,
            clearcoatRoughness: 0.1
        });
        
        const pocketMat = new THREE.MeshStandardMaterial({
            color: 0x0a0a0a,
            roughness: 0.95,
            metalness: 0.05
        });
        
        const addPremiumPocket = (x, z) => {
            const group = new THREE.Group();
            
            const deepHole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.22, 0.14, 0.4, 32),
                pocketMat
            );
            deepHole.position.y = -0.18;
            deepHole.castShadow = true;
            deepHole.receiveShadow = true;
            group.add(deepHole);
            
            const surfaceHole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.22, 0.22, 0.1, 32),
                pocketMat
            );
            surfaceHole.position.y = 0.02;
            surfaceHole.castShadow = true;
            surfaceHole.receiveShadow = true;
            group.add(surfaceHole);
            
            const rimOuter = new THREE.Mesh(
                new THREE.TorusGeometry(0.235, 0.05, 16, 64),
                goldMat
            );
            rimOuter.rotation.x = Math.PI / 2;
            rimOuter.position.y = 0.07;
            rimOuter.castShadow = true;
            group.add(rimOuter);
            
            const rimInner = new THREE.Mesh(
                new THREE.TorusGeometry(0.18, 0.035, 16, 64),
                goldMat
            );
            rimInner.rotation.x = Math.PI / 2;
            rimInner.position.y = 0.035;
            rimInner.castShadow = true;
            group.add(rimInner);
            
            const meshBottom = new THREE.Mesh(
                new THREE.CylinderGeometry(0.14, 0.14, 0.04, 32),
                new THREE.MeshStandardMaterial({
                    color: 0x333333,
                    metalness: 0.7,
                    roughness: 0.4
                })
            );
            meshBottom.position.y = -0.32;
            meshBottom.castShadow = true;
            meshBottom.receiveShadow = true;
            group.add(meshBottom);
            
            const edgeBevel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.22, 0.21, 0.06, 32),
                new THREE.MeshStandardMaterial({
                    color: 0x1a1a1a,
                    roughness: 0.8,
                    metalness: 0.1
                })
            );
            edgeBevel.position.y = -0.01;
            edgeBevel.castShadow = true;
            edgeBevel.receiveShadow = true;
            group.add(edgeBevel);
            
            group.position.set(x, 0.58, z);
            this.scene.add(group);
            this.pockets.push(new THREE.Vector3(x, 0.58, z));
        };
        
        const px = this.tableW / 2 - 0.1;
        const pz = this.tableL / 2 - 0.1;
        
        addPremiumPocket(px, pz);
        addPremiumPocket(-px, pz);
        addPremiumPocket(px, -pz);
        addPremiumPocket(-px, -pz);
        addPremiumPocket(0, pz + 0.05);
        addPremiumPocket(0, -pz - 0.05);
        
        const barrierMat = new THREE.MeshStandardMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0
        });
        
        const addCornerBackBarrier = (x, z, rotationY) => {
            const barrier = new THREE.Mesh(
                new THREE.BoxGeometry(0.58, 0.40, 0.15),
                barrierMat
            );
            barrier.position.set(x, 0.68, z);
            barrier.rotation.y = rotationY;
            this.scene.add(barrier);
        };
        
        const offset = 0.17;
        addCornerBackBarrier(px + offset, pz + offset, Math.PI / 4);
        addCornerBackBarrier(-px - offset, pz + offset, -Math.PI / 4);
        addCornerBackBarrier(px + offset, -pz - offset, -Math.PI / 4);
        addCornerBackBarrier(-px - offset, -pz - offset, Math.PI / 4);
    }
    
    initRails() {
        const railMat = new THREE.MeshStandardMaterial({
            color: 0x063d1f,
            roughness: 0.85,
            metalness: 0.0
        });
        
        const railWoodMat = new THREE.MeshPhysicalMaterial({
            color: 0x2d1810,
            roughness: 0.45,
            metalness: 0.03,
            clearcoat: 0.7,
            clearcoatRoughness: 0.25
        });
        
        const createRail = (w, h, d, x, y, z) => {
            const rail = new THREE.Mesh(
                new THREE.BoxGeometry(w, h * 0.6, d),
                railMat
            );
            rail.position.set(x, y + 0.05, z);
            rail.castShadow = true;
            rail.receiveShadow = true;
            this.scene.add(rail);
            
            const railWood = new THREE.Mesh(
                new THREE.BoxGeometry(w, h * 0.4, d),
                railWoodMat
            );
            railWood.position.set(x, y - 0.03, z);
            railWood.castShadow = true;
            railWood.receiveShadow = true;
            this.scene.add(railWood);
        };
        

        createRail(1.75, 0.15, 0.2, -1.1, 0.68, 1.25);
        createRail(1.75, 0.15, 0.2, 1.1, 0.68, 1.25);
        createRail(1.75, 0.15, 0.2, -1.1, 0.68, -1.25);
        createRail(1.75, 0.15, 0.2, 1.1, 0.68, -1.25);

        createRail(0.2, 0.15, 1.9, 2.3, 0.68, 0);
        createRail(0.2, 0.15, 1.9, -2.3, 0.68, 0);
    }
    
    getPockets() {
        return this.pockets;
    }
    
    getTableDimensions() {
        return {
            width: this.tableW,
            length: this.tableL,
            boundX: 2.25,
            boundZ: 1.18
        };
    }
}
