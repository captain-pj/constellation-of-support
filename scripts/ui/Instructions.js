export class Instructions {
    constructor() {
        this.element = null;
        this.createInstructions();
    }

    createInstructions() {
        this.element = document.createElement('div');
        this.element.className = 'instructions';
        this.element.innerHTML = 'Use mouse wheel, arrow keys (WASD), or drag to scroll. Desert ground stays fixed at bottom. Explore 4000px wide starfield!';
        
        const uiContainer = document.getElementById('ui-container');
        uiContainer.appendChild(this.element);
    }

    updatePosition() {
        // Instructions stay centered at top
        this.element.style.left = '50%';
        this.element.style.transform = 'translateX(-50%)';
    }

    hide() {
        this.element.style.display = 'none';
    }

    show() {
        this.element.style.display = 'block';
    }
} 