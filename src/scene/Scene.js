import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.128.0/examples/jsm/controls/OrbitControls.js';

export class BilliardsScene {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        this.initScene();
        this.initCamera();
        this.initRenderer();
        this.initControls();
        this.initLighting();
    }
    
    initScene() {
        this.scene.background = new THREE.Color(0x05050a);
        this.scene.fog = new THREE.FogExp2(0x05050a, 0.002);
    }
    
    initCamera() {
        this.camera = new THREE.PerspectiveCamera(
            45,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(5.5, 5.2, 7.8);
    }
    
    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.body.appendChild(this.renderer.domElement);
    }
    
    initControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.target.set(0, 0.5, 0);

        // حدود الكاميرا: تبقى داخل الغرفة وفوق الأرض
        this.controls.enablePan = false;
        this.controls.minDistance = 3.5;
        this.controls.maxDistance = 11;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
        this.controls.rotateSpeed = 0.8;

        this.controls.domElement.addEventListener('mousedown', (e) => {

        }, true);
    }
    
    initLighting() {
        // إضاءة أساسية خفيفة — باقي الإضاءة (مصباح الطاولة والشمعدانات) في Environment
        const ambient = new THREE.AmbientLight(0xffe6c8, 0.22);
        this.scene.add(ambient);
    }

        getScene() {
        return this.scene;
    }
    
    getCamera() {
        return this.camera;
    }
    
    getRenderer() {
        return this.renderer;
    }
    
    getControls() {
        return this.controls;
    }
    
    render() {
        this.renderer.render(this.scene, this.camera);
    }
    
    handleResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}
