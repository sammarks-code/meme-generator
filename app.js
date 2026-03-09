const MEME_TEMPLATES = [
    {
        name: 'Drake',
        url: 'https://i.imgflip.com/30b1gx.jpg'
    },
    {
        name: 'Distracted Boyfriend',
        url: 'https://i.imgflip.com/1ur9b0.jpg'
    },
    {
        name: 'Two Buttons',
        url: 'https://i.imgflip.com/1g8my4.jpg'
    },
    {
        name: 'Change My Mind',
        url: 'https://i.imgflip.com/24y43o.jpg'
    },
    {
        name: 'Expanding Brain',
        url: 'https://i.imgflip.com/1jwhww.jpg'
    },
    {
        name: 'Batman Slapping Robin',
        url: 'https://i.imgflip.com/9ehk.jpg'
    }
];

const AVAILABLE_FONTS = [
    { name: 'Impact', value: 'Impact, Helvetica Neue, Helvetica, Arial, sans-serif' },
    { name: 'Arial Black', value: 'Arial Black, Arial Bold, Gadget, sans-serif' },
    { name: 'Comic Sans', value: 'Comic Sans MS, Comic Sans, cursive' },
    { name: 'Helvetica', value: 'Helvetica Neue, Helvetica, Arial, sans-serif' },
    { name: 'Georgia', value: 'Georgia, Times New Roman, serif' },
    { name: 'Times New Roman', value: 'Times New Roman, Times, serif' },
    { name: 'Courier New', value: 'Courier New, Courier, monospace' },
    { name: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
    { name: 'Trebuchet MS', value: 'Trebuchet MS, Lucida Grande, sans-serif' },
    { name: 'Palatino', value: 'Palatino Linotype, Book Antiqua, Palatino, serif' }
];

class MemeGenerator {
    constructor() {
        this.canvas = document.getElementById('meme-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.placeholder = document.getElementById('canvas-placeholder');
        this.canvasContainer = document.querySelector('.canvas-container');
        
        this.currentImage = null;
        this.textBoxes = [];
        this.selectedTextIndex = -1;
        this.isDragging = false;
        this.isResizing = false;
        this.resizeEdge = null;
        this.dragOffset = { x: 0, y: 0 };
        
        this.initTemplates();
        this.initFontSelector();
        this.initEventListeners();
    }
    
    initFontSelector() {
        const select = document.getElementById('font-family');
        AVAILABLE_FONTS.forEach(font => {
            const option = document.createElement('option');
            option.value = font.value;
            option.textContent = font.name;
            option.style.fontFamily = font.value;
            select.appendChild(option);
        });
    }
    
    initTemplates() {
        const grid = document.getElementById('templates-grid');
        
        MEME_TEMPLATES.forEach((template, index) => {
            const thumb = document.createElement('div');
            thumb.className = 'template-thumb';
            thumb.innerHTML = `<img src="${template.url}" alt="${template.name}" crossorigin="anonymous">`;
            thumb.addEventListener('click', () => this.loadTemplate(index));
            grid.appendChild(thumb);
        });
    }
    
    initEventListeners() {
        document.getElementById('image-upload').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.loadUploadedImage(e.target.files[0]);
            }
        });
        
        document.getElementById('add-text-btn').addEventListener('click', () => {
            this.addTextBox();
        });
        
        document.getElementById('download-btn').addEventListener('click', () => {
            this.downloadMeme();
        });
        
        document.getElementById('text-input').addEventListener('input', (e) => {
            if (this.selectedTextIndex >= 0) {
                this.textBoxes[this.selectedTextIndex].text = e.target.value.toUpperCase();
                this.render();
                this.updateTextList();
            }
        });
        
        document.getElementById('font-size').addEventListener('input', (e) => {
            const size = parseInt(e.target.value);
            document.getElementById('font-size-value').textContent = size;
            if (this.selectedTextIndex >= 0) {
                this.textBoxes[this.selectedTextIndex].fontSize = size;
                this.render();
                this.updateTextList();
            }
        });
        
        document.getElementById('font-family').addEventListener('change', (e) => {
            if (this.selectedTextIndex >= 0) {
                this.textBoxes[this.selectedTextIndex].fontFamily = e.target.value;
                this.render();
                this.updateTextList();
            }
        });
        
        document.getElementById('box-width').addEventListener('input', (e) => {
            const width = parseInt(e.target.value);
            document.getElementById('box-width-value').textContent = width;
            if (this.selectedTextIndex >= 0) {
                this.textBoxes[this.selectedTextIndex].boxWidth = width;
                this.render();
            }
        });
        
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.selectedTextIndex >= 0 && this.currentImage) {
                    const position = btn.dataset.position;
                    const textBox = this.textBoxes[this.selectedTextIndex];
                    textBox.x = this.canvas.width / 2;
                    
                    if (position === 'top') {
                        textBox.y = textBox.fontSize + 20;
                    } else if (position === 'center') {
                        textBox.y = this.canvas.height / 2;
                    } else if (position === 'bottom') {
                        textBox.y = this.canvas.height - 30;
                    }
                    
                    this.render();
                }
            });
        });
        
        document.getElementById('delete-text-btn').addEventListener('click', () => {
            if (this.selectedTextIndex >= 0) {
                this.textBoxes.splice(this.selectedTextIndex, 1);
                this.selectedTextIndex = -1;
                document.getElementById('text-editor').style.display = 'none';
                this.updateTextList();
                this.render();
            }
        });
        
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.handleMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.handleMouseUp());
        
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        this.canvas.addEventListener('touchend', () => this.handleMouseUp());
    }
    
    loadTemplate(index) {
        const template = MEME_TEMPLATES[index];
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
            this.setImage(img);
            
            document.querySelectorAll('.template-thumb').forEach((thumb, i) => {
                thumb.classList.toggle('active', i === index);
            });
        };
        
        img.onerror = () => {
            alert('Failed to load template. Please try another or upload your own image.');
        };
        
        img.src = template.url;
    }
    
    loadUploadedImage(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.setImage(img);
                
                document.querySelectorAll('.template-thumb').forEach(thumb => {
                    thumb.classList.remove('active');
                });
            };
            img.src = e.target.result;
        };
        
        reader.readAsDataURL(file);
    }
    
    setImage(img) {
        this.currentImage = img;
        
        const maxWidth = 800;
        const maxHeight = 600;
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
            height = (maxWidth / width) * height;
            width = maxWidth;
        }
        
        if (height > maxHeight) {
            width = (maxHeight / height) * width;
            height = maxHeight;
        }
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        this.placeholder.style.display = 'none';
        this.canvas.classList.add('visible');
        this.canvasContainer.classList.add('has-image');
        document.getElementById('download-btn').disabled = false;
        
        this.render();
    }
    
    addTextBox() {
        if (!this.currentImage) {
            alert('Please select a template or upload an image first.');
            return;
        }
        
        const textBox = {
            text: 'YOUR TEXT HERE',
            x: this.canvas.width / 2,
            y: this.textBoxes.length === 0 ? 50 : this.canvas.height - 50,
            fontSize: 48,
            fontFamily: AVAILABLE_FONTS[0].value,
            boxWidth: Math.min(this.canvas.width - 40, 400)
        };
        
        this.textBoxes.push(textBox);
        this.selectTextBox(this.textBoxes.length - 1);
        this.updateTextList();
        this.render();
    }
    
    selectTextBox(index) {
        this.selectedTextIndex = index;
        const textBox = this.textBoxes[index];
        
        document.getElementById('text-editor').style.display = 'block';
        document.getElementById('text-input').value = textBox.text;
        document.getElementById('font-size').value = textBox.fontSize;
        document.getElementById('font-size-value').textContent = textBox.fontSize;
        document.getElementById('font-family').value = textBox.fontFamily;
        document.getElementById('box-width').value = textBox.boxWidth;
        document.getElementById('box-width-value').textContent = textBox.boxWidth;
        
        document.querySelectorAll('.text-item').forEach((item, i) => {
            item.classList.toggle('active', i === index);
        });
        
        this.render();
    }
    
    updateTextList() {
        const list = document.getElementById('text-list');
        list.innerHTML = '';
        
        this.textBoxes.forEach((textBox, index) => {
            const fontName = AVAILABLE_FONTS.find(f => f.value === textBox.fontFamily)?.name || 'Impact';
            const item = document.createElement('div');
            item.className = 'text-item' + (index === this.selectedTextIndex ? ' active' : '');
            item.innerHTML = `
                <span class="text-item-preview">${textBox.text || 'Empty text'}</span>
                <span class="text-item-size">${textBox.fontSize}px · ${fontName}</span>
            `;
            item.addEventListener('click', () => this.selectTextBox(index));
            list.appendChild(item);
        });
    }
    
    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }
    
    getTouchPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const touch = e.touches[0];
        
        return {
            x: (touch.clientX - rect.left) * scaleX,
            y: (touch.clientY - rect.top) * scaleY
        };
    }
    
    hitTestTextBox(pos) {
        for (let i = this.textBoxes.length - 1; i >= 0; i--) {
            const textBox = this.textBoxes[i];
            const lines = this.wrapText(textBox);
            const lineHeight = textBox.fontSize * 1.2;
            const totalHeight = lines.length * lineHeight;
            const padding = 8;
            
            const left = textBox.x - textBox.boxWidth / 2 - padding;
            const right = textBox.x + textBox.boxWidth / 2 + padding;
            const top = textBox.y - totalHeight + lineHeight - textBox.fontSize - padding;
            const bottom = top + totalHeight + padding * 2;
            
            if (pos.x >= left && pos.x <= right && pos.y >= top && pos.y <= bottom) {
                return i;
            }
        }
        return -1;
    }
    
    hitTestResizeHandle(pos) {
        if (this.selectedTextIndex < 0) return null;
        
        const textBox = this.textBoxes[this.selectedTextIndex];
        const lines = this.wrapText(textBox);
        const lineHeight = textBox.fontSize * 1.2;
        const totalHeight = lines.length * lineHeight;
        const padding = 8;
        const handleSize = 14;
        
        const left = textBox.x - textBox.boxWidth / 2 - padding;
        const right = textBox.x + textBox.boxWidth / 2 + padding;
        const top = textBox.y - totalHeight + lineHeight - textBox.fontSize - padding;
        const centerY = top + (totalHeight + padding * 2) / 2;
        
        if (Math.abs(pos.x - right) < handleSize && Math.abs(pos.y - centerY) < handleSize) {
            return 'right';
        }
        if (Math.abs(pos.x - left) < handleSize && Math.abs(pos.y - centerY) < handleSize) {
            return 'left';
        }
        return null;
    }
    
    measureText(textBox) {
        this.ctx.font = `bold ${textBox.fontSize}px ${textBox.fontFamily}`;
        const lines = this.wrapText(textBox);
        let maxWidth = 0;
        
        lines.forEach(line => {
            const metrics = this.ctx.measureText(line);
            maxWidth = Math.max(maxWidth, metrics.width);
        });
        
        return {
            width: Math.min(maxWidth, textBox.boxWidth),
            height: textBox.fontSize * lines.length
        };
    }
    
    wrapText(textBox) {
        this.ctx.font = `bold ${textBox.fontSize}px ${textBox.fontFamily}`;
        const paragraphs = textBox.text.split('\n');
        const wrappedLines = [];
        
        paragraphs.forEach(paragraph => {
            const words = paragraph.split(' ');
            let currentLine = '';
            
            words.forEach(word => {
                const testLine = currentLine ? currentLine + ' ' + word : word;
                const metrics = this.ctx.measureText(testLine);
                
                if (metrics.width > textBox.boxWidth && currentLine) {
                    wrappedLines.push(currentLine);
                    currentLine = word;
                } else {
                    currentLine = testLine;
                }
            });
            
            if (currentLine) {
                wrappedLines.push(currentLine);
            } else if (paragraph === '') {
                wrappedLines.push('');
            }
        });
        
        return wrappedLines.length > 0 ? wrappedLines : [''];
    }
    
    handleMouseDown(e) {
        const pos = this.getMousePos(e);
        
        const resizeEdge = this.hitTestResizeHandle(pos);
        if (resizeEdge) {
            this.isResizing = true;
            this.resizeEdge = resizeEdge;
            this.canvas.style.cursor = 'ew-resize';
            return;
        }
        
        const hitIndex = this.hitTestTextBox(pos);
        
        if (hitIndex >= 0) {
            this.isDragging = true;
            this.selectTextBox(hitIndex);
            this.dragOffset = {
                x: pos.x - this.textBoxes[hitIndex].x,
                y: pos.y - this.textBoxes[hitIndex].y
            };
            this.canvas.style.cursor = 'grabbing';
        }
    }
    
    handleMouseMove(e) {
        const pos = this.getMousePos(e);
        
        if (this.isResizing && this.selectedTextIndex >= 0) {
            const textBox = this.textBoxes[this.selectedTextIndex];
            const minWidth = 50;
            const maxWidth = this.canvas.width - 20;
            
            if (this.resizeEdge === 'right') {
                const newHalfWidth = pos.x - textBox.x;
                textBox.boxWidth = Math.max(minWidth, Math.min(maxWidth, newHalfWidth * 2));
            } else if (this.resizeEdge === 'left') {
                const newHalfWidth = textBox.x - pos.x;
                textBox.boxWidth = Math.max(minWidth, Math.min(maxWidth, newHalfWidth * 2));
            }
            
            document.getElementById('box-width').value = Math.round(textBox.boxWidth);
            document.getElementById('box-width-value').textContent = Math.round(textBox.boxWidth);
            this.render();
        } else if (this.isDragging && this.selectedTextIndex >= 0) {
            this.textBoxes[this.selectedTextIndex].x = pos.x - this.dragOffset.x;
            this.textBoxes[this.selectedTextIndex].y = pos.y - this.dragOffset.y;
            this.render();
        } else {
            const resizeEdge = this.hitTestResizeHandle(pos);
            if (resizeEdge) {
                this.canvas.style.cursor = 'ew-resize';
            } else {
                const hitIndex = this.hitTestTextBox(pos);
                this.canvas.style.cursor = hitIndex >= 0 ? 'grab' : 'crosshair';
            }
        }
    }
    
    handleMouseUp() {
        this.isDragging = false;
        this.isResizing = false;
        this.resizeEdge = null;
        this.canvas.style.cursor = 'crosshair';
    }
    
    handleTouchStart(e) {
        e.preventDefault();
        const pos = this.getTouchPos(e);
        const hitIndex = this.hitTestTextBox(pos);
        
        if (hitIndex >= 0) {
            this.isDragging = true;
            this.selectTextBox(hitIndex);
            this.dragOffset = {
                x: pos.x - this.textBoxes[hitIndex].x,
                y: pos.y - this.textBoxes[hitIndex].y
            };
        }
    }
    
    handleTouchMove(e) {
        e.preventDefault();
        if (this.isDragging && this.selectedTextIndex >= 0) {
            const pos = this.getTouchPos(e);
            this.textBoxes[this.selectedTextIndex].x = pos.x - this.dragOffset.x;
            this.textBoxes[this.selectedTextIndex].y = pos.y - this.dragOffset.y;
            this.render();
        }
    }
    
    render() {
        if (!this.currentImage) return;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(this.currentImage, 0, 0, this.canvas.width, this.canvas.height);
        
        this.textBoxes.forEach((textBox, index) => {
            this.renderText(textBox, index === this.selectedTextIndex);
        });
    }
    
    renderText(textBox, isSelected) {
        const lines = this.wrapText(textBox);
        const lineHeight = textBox.fontSize * 1.2;
        
        this.ctx.font = `bold ${textBox.fontSize}px ${textBox.fontFamily}`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'bottom';
        
        lines.forEach((line, i) => {
            const y = textBox.y + (i - lines.length + 1) * lineHeight + lineHeight;
            
            this.ctx.strokeStyle = 'black';
            this.ctx.lineWidth = textBox.fontSize / 5;
            this.ctx.lineJoin = 'round';
            this.ctx.miterLimit = 2;
            this.ctx.strokeText(line, textBox.x, y);
            
            this.ctx.fillStyle = 'white';
            this.ctx.fillText(line, textBox.x, y);
        });
        
        if (isSelected) {
            const wrappedLines = this.wrapText(textBox);
            const totalHeight = wrappedLines.length * lineHeight;
            const padding = 8;
            const left = textBox.x - textBox.boxWidth / 2 - padding;
            const top = textBox.y - totalHeight + lineHeight - textBox.fontSize - padding;
            const width = textBox.boxWidth + padding * 2;
            const height = totalHeight + padding * 2;
            
            this.ctx.strokeStyle = '#6366f1';
            this.ctx.lineWidth = 3;
            this.ctx.setLineDash([]);
            this.ctx.strokeRect(left, top, width, height);
            
            const handleSize = 10;
            this.ctx.fillStyle = '#6366f1';
            this.ctx.fillRect(left + width - handleSize/2, top + height/2 - handleSize/2, handleSize, handleSize);
            this.ctx.fillRect(left - handleSize/2, top + height/2 - handleSize/2, handleSize, handleSize);
        }
    }
    
    downloadMeme() {
        if (!this.currentImage) return;
        
        const wasSelected = this.selectedTextIndex;
        this.selectedTextIndex = -1;
        this.render();
        
        const link = document.createElement('a');
        link.download = `meme-${Date.now()}.png`;
        link.href = this.canvas.toDataURL('image/png');
        link.click();
        
        this.selectedTextIndex = wasSelected;
        this.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new MemeGenerator();
    initBackgroundMusic();
});

function initBackgroundMusic() {
    const audio = document.getElementById('bg-music');
    const toggleBtn = document.getElementById('music-toggle');
    const iconOn = document.getElementById('music-icon-on');
    const iconOff = document.getElementById('music-icon-off');
    
    audio.volume = 0.3;
    
    let isPlaying = false;
    
    toggleBtn.addEventListener('click', () => {
        if (isPlaying) {
            audio.pause();
            toggleBtn.classList.remove('playing');
            iconOn.style.display = 'none';
            iconOff.style.display = 'block';
        } else {
            audio.play().catch(() => {});
            toggleBtn.classList.add('playing');
            iconOn.style.display = 'block';
            iconOff.style.display = 'none';
        }
        isPlaying = !isPlaying;
    });
    
    document.body.addEventListener('click', () => {
        if (!isPlaying) {
            audio.play().then(() => {
                isPlaying = true;
                toggleBtn.classList.add('playing');
                iconOn.style.display = 'block';
                iconOff.style.display = 'none';
            }).catch(() => {});
        }
    }, { once: true });
}
