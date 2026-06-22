/**
 * PostToPod - Video Creator Engine (Visual Enhanced Version)
 */

window.p2pCreateVideo = function(selectedHeadings, thumbnailUrl, postTitle, selectedBgm) {
    return new Promise((resolve, reject) => {
        const canvas = document.getElementById('p2p-video-canvas');
        if (!canvas) {
            return reject(new Error('Canvas element not found.'));
        }
        const ctx = canvas.getContext('2d');

        // 定数設定（TikTok / Shorts 標準の 9:16 縦型サイズ）
        const CANVAS_WIDTH = 1080;
        const CANVAS_HEIGHT = 1920;
        const FPS = 30;
        const DURATION_PER_SLIDE = 3;

        const slides = [];
        slides.push({ text: postTitle, type: 'title' });
        selectedHeadings.forEach(h => {
            slides.push({ text: h.text, type: 'heading' });
        });
        slides.push({ text: '続きはブログで！\nプロフィールからチェック', type: 'end' });

        const totalSlides = slides.length;
        const totalDuration = totalSlides * DURATION_PER_SLIDE;

        // 背景画像のロード
        const bgImage = new Image();
        bgImage.crossOrigin = 'anonymous';
        const hasImage = !!thumbnailUrl;

        let isStarted = false;
        function safeStart() {
            if (isStarted) return;
            isStarted = true;
            startRecording();
        }

        if (hasImage) {
            bgImage.onload = function() { safeStart(); };
            bgImage.onerror = function() { safeStart(); };
            bgImage.src = thumbnailUrl;
            if (bgImage.complete || bgImage.naturalWidth > 0) { safeStart(); }
        } else {
            setTimeout(safeStart, 100);
        }

        function startRecording() {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const bgmPath = (selectedBgm && selectedBgm !== 'none' && p2pData.pluginUrl)
                ? p2pData.pluginUrl + 'assets/audio/' + selectedBgm
                : '';

            const audioEl = new Audio(bgmPath);
            audioEl.loop = true;
            audioEl.crossOrigin = 'anonymous';

            let canvasStream = canvas.captureStream(FPS);

            if (bgmPath) {
                const source = audioCtx.createMediaElementSource(audioEl);
                const dest = audioCtx.createMediaStreamDestination();
                source.connect(dest);
                const audioTrack = dest.stream.getAudioTracks()[0];
                if (audioTrack) { canvasStream.addTrack(audioTrack); }
            }

            let options = { mimeType: 'video/mp4;codecs=avc1.42c00d,mp4a.40.2' };
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                options = { mimeType: 'video/webm;codecs=vp9,opus' };
            }

            let mediaRecorder = new MediaRecorder(canvasStream, options);
            const chunks = [];
            mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

            mediaRecorder.onstop = () => {
                if (bgmPath) { audioEl.pause(); }
                audioCtx.close().catch(() => {});
                const videoBlob = new Blob(chunks, { type: mediaRecorder.mimeType });
                resolve(videoBlob);
            };

            let currentFrame = 0;
            const totalFrames = totalDuration * FPS;

            if (bgmPath) {
                audioEl.play().catch(err => console.log("Audio play prevented: ", err));
            }

            mediaRecorder.start();

            function drawLoop() {
                if (currentFrame >= totalFrames) {
                    mediaRecorder.stop();
                    return;
                }

                const currentTime = currentFrame / FPS;
                const currentSlideIndex = Math.min(Math.floor(currentTime / DURATION_PER_SLIDE), totalSlides - 1);
                const slideProgress = (currentTime % DURATION_PER_SLIDE) / DURATION_PER_SLIDE;
                const currentSlide = slides[currentSlideIndex];

                ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

                // --- ✨ 強化ポイント1: 2レイヤーリッチ背景の描画 ---
                ctx.save();
                if (hasImage && bgImage.complete && bgImage.naturalWidth > 0) {
                    // [レイヤー1] 背面のボケ背景（全面に引き伸ばしてブラーをかける）
                    ctx.filter = 'blur(30px) brightness(0.4)';
                    const scaleBackground = Math.max(CANVAS_WIDTH / bgImage.naturalWidth, CANVAS_HEIGHT / bgImage.naturalHeight);
                    const bgW = bgImage.naturalWidth * scaleBackground;
                    const bgH = bgImage.naturalHeight * scaleBackground;
                    ctx.drawImage(bgImage, (CANVAS_WIDTH - bgW) / 2, (CANVAS_HEIGHT - bgH) / 2, bgW, bgH);
                    ctx.filter = 'none'; // フィルターリセット

                    // [レイヤー2] 中央のメイン画像（ジワジワ迫るズームアニメーション付き）
                    const baseScale = CANVAS_WIDTH / bgImage.naturalWidth; // 横幅ぴったりに合わせる
                    const zoom = baseScale * (1 + slideProgress * 0.05); // 5%の微細なズーム
                    const imgW = bgImage.naturalWidth * zoom;
                    const imgH = bgImage.naturalHeight * zoom;
                    const imgX = (CANVAS_WIDTH - imgW) / 2;
                    const imgY = (CANVAS_HEIGHT - imgH) / 2; // 中央配置

                    ctx.drawImage(bgImage, imgX, imgY, imgW, imgH);

                    // 画像全体の視認性を上げるグラデーションシャドウをうっすら重ねる
                    const shadowGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
                    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
                    shadowGrad.addColorStop(0.5, 'rgba(0,0,0,0.1)');
                    shadowGrad.addColorStop(1, 'rgba(0,0,0,0.4)');
                    ctx.fillStyle = shadowGrad;
                    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

                } else {
                    // 画像がない場合は超今風のグラデーションアニメーション背景
                    const angle = currentTime * 0.5; // 時間経過でグラデーションが少しずつ回転
                    const x2 = CANVAS_WIDTH * Math.cos(angle);
                    const y2 = CANVAS_HEIGHT * Math.sin(angle);
                    const gradient = ctx.createLinearGradient(0, 0, x2, y2);
                    gradient.addColorStop(0, '#1e1b4b'); // 深いインディゴ
                    gradient.addColorStop(0.5, '#311042'); // ディープパープル
                    gradient.addColorStop(1, '#111827'); // ダークグレー
                    ctx.fillStyle = gradient;
                    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                }
                ctx.restore();

                // --- ✨ 強化ポイント2: テロップ＆半透明座布団の描画 ---
                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                // フェードイン効果
                let alpha = 1;
                if (slideProgress < 0.12) {
                    alpha = slideProgress / 0.12;
                }
                ctx.globalAlpha = alpha;

                // スタイルアサイン
                if (currentSlide.type === 'title') {
                    ctx.fillStyle = '#FFDE4D'; // 目立つイエロー
                    ctx.font = 'bold 76px sans-serif';
                } else if (currentSlide.type === 'end') {
                    ctx.fillStyle = '#5eead4'; // 鮮やかなティール
                    ctx.font = 'bold 68px sans-serif';
                } else {
                    ctx.fillStyle = '#FFFFFF'; // ホワイト
                    ctx.font = 'bold 60px sans-serif';
                }

                const maxTextWidth = CANVAS_WIDTH - 200;
                const lineHeight = currentSlide.type === 'title' ? 110 : 90;

                // テキストと座布団をまとめて描画するラップ関数を呼び出し
                drawTextWithBox(ctx, currentSlide.text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, maxTextWidth, lineHeight, currentSlide.type);

                ctx.restore();

                // --- 最上部プログレスバーの描画 ---
                ctx.fillStyle = '#FFDE4D';
                const barWidth = (currentTime / totalDuration) * CANVAS_WIDTH;
                ctx.fillRect(0, 0, barWidth, 18); // 少し太くして存在感をアップ

                currentFrame++;
                requestAnimationFrame(drawLoop);
            }

            requestAnimationFrame(drawLoop);
        }

        /**
         * 🎬 新設：文字の後ろに半透明の黒い「座布団（ボックス）」を敷き、視認性を爆上げする関数
         */
        function drawTextWithBox(context, text, x, y, maxWidth, lineHeight, slideType) {
            const paragraphs = text.split('\n');
            let lines = [];

            paragraphs.forEach(p => {
                const words = p.split('');
                let currentLine = '';

                for (let n = 0; n < words.length; n++) {
                    let testLine = currentLine + words[n];
                    let metrics = context.measureText(testLine);
                    if (metrics.width > maxWidth && n > 0) {
                        lines.push(currentLine);
                        currentLine = words[n];
                    } else {
                        currentLine = testLine;
                    }
                }
                lines.push(currentLine);
            });

            const totalHeight = lines.length * lineHeight;
            let startY = y - (totalHeight / 2) + (lineHeight / 2);

            // 1. 先にすべての行の「座布団（背景ボックス）」を描画
            context.save();
            lines.forEach((line, index) => {
                const metrics = context.measureText(line);
                const boxWidth = metrics.width + 60; // 左右の余白
                const boxHeight = lineHeight - 10;   // 上下の隙間調整
                const boxX = x - (boxWidth / 2);
                const boxY = (startY + (index * lineHeight)) - (boxHeight / 2);

                // 角丸ボックスの描画
                context.fillStyle = 'rgba(0, 0, 0, 0.75)'; // 高級感のある濃いめの半透明黒
                context.beginPath();
                context.roundRect(boxX, boxY, boxWidth, boxHeight, 16); // 半径16pxの角丸
                context.fill();
            });
            context.restore();

            // 2. その上から文字を描画（座布団があるのでフチ取りがなくてもクッキリ！）
            for (let i = 0; i < lines.length; i++) {
                // 保険用の薄いフチ取り
                context.strokeStyle = 'rgba(0,0,0,0.3)';
                context.lineWidth = 6;
                context.strokeText(lines[i], x, startY);

                context.fillText(lines[i], x, startY);
                startY += lineHeight;
            }
        }
    });
};