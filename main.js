import * as THREE from 'three';
import TWEEN from 'three/addons/libs/tween.module.js';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

// ---- Helper function ----
function parseJwt(token) {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
        atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    return JSON.parse(jsonPayload);
}

// ---- Google Login ----
window.handleCredentialResponse = function (response) {
    const user = parseJwt(response.credential);
    console.log("用户信息:", user);

    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('container').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'block';
    document.getElementById('menu').style.display = 'block';

    initThreeJS();
};

document.getElementById('logoutBtn').addEventListener('click', () => {
    google.accounts.id.disableAutoSelect();
    document.getElementById('container').innerHTML = '';
    document.getElementById('container').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'none';
    document.getElementById('menu').style.display = 'none';
    document.getElementById('loginSection').style.display = 'block';

    objects.length = 0;
    targets.grid.length = 0;
    targets.sphere.length = 0;
    targets.helix.length = 0;
    targets.table.length = 0;
});

// ---- Three.js ----
let camera, scene, renderer, controls;
const objects = [];
const targets = { grid: [], sphere: [], helix: [], table: [] };

const SHEET_ID = '1EPT-nS6kT-5VVAzik6b3pYovsyS9vNjZHAN5qBhuK1U';
const SHEET_NAME = 'Data Template';
const API_KEY = 'AIzaSyBCn1mVCi9rtwJn8OR8kpHfYGnXHfX1KT8';

async function getSheetData() {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    const rows = data.values.slice(1);
    return rows.map(row => ({
        name: row[0],
        photo: row[1],
        age: row[2],
        country: row[3],
        interest: row[4],
        netWorth: row[5]
    }));
}

async function initThreeJS() {
    const elements = await getSheetData();

    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 10000);
    camera.position.z = 3000;
    scene = new THREE.Scene();

    elements.forEach((el, i) => {
        const elementDiv = document.createElement('div');
        elementDiv.className = 'element';

        // ---- 根据 Net Worth 设置渐变颜色 ----
        const net = parseFloat(el.netWorth.replace(/[^0-9.]/g, ''));
        let bgGradient = '';
        let borderColor = '';

        if (net < 100000) {
            // 红色
            bgGradient = 'linear-gradient(to bottom, rgba(72, 4, 4, 0.8), rgba(35, 3, 3, 0.6))';
            borderColor = 'rgba(255, 100, 100, 0.8)';
        } else if (net <= 200000) {
            // 黄色
            bgGradient = 'linear-gradient(to bottom, rgba(73, 73, 5, 0.8), rgba(28, 28, 2, 0.6))';
            borderColor = 'rgba(255, 255, 150, 0.8)';
        } else {
            // 绿色
            bgGradient = 'linear-gradient(to bottom, rgba(3, 69, 3, 0.8), rgba(2, 23, 2, 0.6))';
            borderColor = 'rgba(150, 255, 150, 0.8)';
        }

        elementDiv.style.background = bgGradient;
        elementDiv.style.border = `2px solid ${borderColor}`;
        elementDiv.style.borderRadius = '10px';
        elementDiv.style.boxShadow = `0 0 10px ${borderColor}`;
        elementDiv.style.width = '140px';
        elementDiv.style.height = '180px';
        elementDiv.style.color = '#fff';

        // ---- 基础样式 ----
        elementDiv.style.position = 'relative'; // 让绝对定位生效
        elementDiv.style.textAlign = 'center';
        elementDiv.style.paddingTop = '10px';

        // ---- 国籍 左上 ----
        const countryDiv = document.createElement('div');
        countryDiv.textContent = el.country;
        countryDiv.style.position = 'absolute';
        countryDiv.style.left = '5px';
        countryDiv.style.top = '5px';
        countryDiv.style.fontSize = '12px';
        countryDiv.style.color = 'rgba(249, 249, 249, 1)';
        elementDiv.appendChild(countryDiv);

        // ---- 年龄 右上 ----
        const ageDiv = document.createElement('div');
        ageDiv.textContent = el.age;
        ageDiv.style.position = 'absolute';
        ageDiv.style.right = '5px';
        ageDiv.style.top = '5px';
        ageDiv.style.fontSize = '12px';
        ageDiv.style.color = 'rgba(255, 255, 255, 1)';
        elementDiv.appendChild(ageDiv);

        // ---- 照片 ----
        const img = document.createElement('img');
        img.src = el.photo;
        img.style.width = '100px';
        img.style.height = '100px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '0'; // 四方形
        elementDiv.appendChild(img);

        // ---- 名字 ----
        const nameDiv = document.createElement('div');
        nameDiv.textContent = el.name;
        nameDiv.style.fontSize = '14px';
        nameDiv.style.color = 'rgba(255, 255, 255, 1)';
        nameDiv.style.marginTop = '5px';
        elementDiv.appendChild(nameDiv);

        // ---- 兴趣 ----
        const interestDiv = document.createElement('div');
        interestDiv.textContent = el.interest;
        interestDiv.style.fontSize = '12px';
        interestDiv.style.color = 'rgba(255, 255, 255, 1)';
        interestDiv.style.marginTop = '2px';
        elementDiv.appendChild(interestDiv);

        // ---- CSS3DObject ----
        const obj = new CSS3DObject(elementDiv);
        obj.position.set(
            (Math.random() - 0.5) * 4000,
            (Math.random() - 0.5) * 4000,
            (Math.random() - 0.5) * 4000
        );
        scene.add(obj);
        objects.push(obj);

        // ---- 生成 Grid / Table / Sphere / Helix 目标位置 ----
        createTargets(i, elements.length);
    });


    renderer = new CSS3DRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.getElementById('container').appendChild(renderer.domElement);

    controls = new TrackballControls(camera, renderer.domElement);
    controls.minDistance = 500;
    controls.maxDistance = 6000;
    controls.addEventListener('change', render);

    document.getElementById('grid').addEventListener('click', () => transform(targets.grid, 2000));
    document.getElementById('sphere').addEventListener('click', () => transform(targets.sphere, 2000));
    document.getElementById('helix').addEventListener('click', () => transform(targets.helix, 2000));
    document.getElementById('table').addEventListener('click', () => transform(targets.table, 2000));

    transform(targets.grid, 2000);
    window.addEventListener('resize', onWindowResize);
    animate();
}

// ---- Helper: Create Targets ----
function createTargets(i, length) {
    const spacingX = 250, spacingY = 250, spacingZ = 250;
    const gx = i % 5;
    const gy = Math.floor(i / 5) % 4;
    const gz = Math.floor(i / 20);
    const objGrid = new THREE.Object3D();
    objGrid.position.set((gx - 2) * spacingX, (2 - gy) * spacingY, (gz - 2) * spacingZ);
    targets.grid.push(objGrid);

    const tableCols = 20;
    const tableSpacingX = 150, tableSpacingY = 200;
    const objTable = new THREE.Object3D();
    objTable.position.set((i % tableCols) * tableSpacingX - (tableCols * tableSpacingX) / 2,
        -(Math.floor(i / tableCols) * tableSpacingY) + 1000, 0);
    targets.table.push(objTable);

    // ---- Sphere 布局 ----
    const vector = new THREE.Vector3();
    const radius = 1000;

    const phi = Math.acos(-1 + (2 * i) / length);
    const theta = Math.sqrt(length * Math.PI) * phi;

    const objSphere = new THREE.Object3D();
    objSphere.position.setFromSphericalCoords(radius, phi, theta);

    // 面朝外：将目标向量设置为自身坐标的两倍（从中心指向外）
    vector.copy(objSphere.position).multiplyScalar(2);
    objSphere.lookAt(vector);

    targets.sphere.push(objSphere);

    // Helix
    const helixRadius = 1000;
    const separationY = 10; // 每个 tile y 方向间距
    const helixGap = 2500;

    const thetaHelix = i * 0.2;
    const y = -i * separationY;

    // 左螺旋
    const objLeft = new THREE.Object3D();
    objLeft.position.set(-helixGap / 2 + helixRadius * Math.sin(thetaHelix), y, helixRadius * Math.cos(thetaHelix));

    // 面朝外：从中心指向对象位置的方向
    const vectorLeft = new THREE.Vector3();
    vectorLeft.set(objLeft.position.x * 2, objLeft.position.y, objLeft.position.z * 2);
    objLeft.lookAt(vectorLeft);

    targets.helix.push(objLeft);

    // 右螺旋
    const objRight = new THREE.Object3D();
    objRight.position.set(helixGap / 2 + helixRadius * Math.sin(thetaHelix), y, helixRadius * Math.cos(thetaHelix));

    // 面朝外
    const vectorRight = new THREE.Vector3();
    vectorRight.set(objRight.position.x * 2, objRight.position.y, objRight.position.z * 2);
    objRight.lookAt(vectorRight);

    targets.helix.push(objRight);
}

// ---- Transform / Animate ----
function transform(targetsArray, duration) {
    TWEEN.removeAll();
    for (let i = 0; i < objects.length; i++) {
        const object = objects[i];
        const target = targetsArray[i];
        new TWEEN.Tween(object.position)
            .to({ x: target.position.x, y: target.position.y, z: target.position.z }, Math.random() * duration + duration)
            .easing(TWEEN.Easing.Exponential.InOut).start();
        new TWEEN.Tween(object.rotation)
            .to({ x: target.rotation?.x || 0, y: target.rotation?.y || 0, z: target.rotation?.z || 0 }, Math.random() * duration + duration)
            .easing(TWEEN.Easing.Exponential.InOut).start();
    }
    new TWEEN.Tween(this).to({}, duration * 2).onUpdate(render).start();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    render();
}

function animate() {
    requestAnimationFrame(animate);
    TWEEN.update();
    controls.update();
}

function render() {
    targets.helix.forEach(obj => obj.lookAt(camera.position));
    renderer.render(scene, camera);
}
