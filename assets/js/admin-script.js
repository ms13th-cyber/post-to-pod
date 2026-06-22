jQuery(document).ready(function($) {
	'use strict';

	// メインファイルから渡されたデータ（p2pData）の確認
	if (typeof p2pData === 'undefined') {
		return;
	}

	// セレクタのキャッシュ
	const $scanBtn          = $('#p2p-scan-btn');
	const $headingWrapper  = $('#p2p-heading-list-wrapper');
	const $headingList     = $('#p2p-heading-list');
	const $generateBtn     = $('#p2p-generate-btn');
	const $resultArea      = $('#p2p-result-area');
	const $downloadLink    = $('#p2p-download-link');
	const $shareTextBtn    = $('#p2p-share-text-btn');
	const $canvasStatus    = $('#p2p-canvas-status');

	// 抽出した見出しデータを保持する配列
	let scrapedHeadings = [];

	/**
	 * 1. クラシックエディターからHTMLを取得して見出しをスキャン
	 */
	$scanBtn.on('click', function() {
		let content = '';

		// TinyMCE（ビジュアルモード）が有効で、非表示でない場合
		if (typeof tinyMCE !== 'undefined' && tinyMCE.activeEditor && !tinyMCE.activeEditor.isHidden()) {
			content = tinyMCE.activeEditor.getContent();
		} else {
			// テキストモード、または通常のtextareaから取得
			content = $('#content').val();
		}

		if (!content) {
			alert('記事の本文が空です。文章を入力してからスキャンしてください。');
			return;
		}

		// 一時的なDOMを作成してパース
		const $tempDom = $('<div>').html(content);
		$headingList.empty(); // リストを初期化
		scrapedHeadings = []; // 配列を初期化

		// H2, H3, H4 を順番にスキャン
		$tempDom.find('h2, h3, h4').each(function(index) {
			const $heading = $(this);
			const tagName  = $heading.prop('tagName').toLowerCase(); // 'h2' など
			const text     = $heading.text().trim();

			if (text) {
				scrapedHeadings.push({
					id: index,
					tag: tagName,
					text: text
				});

				// UI用のリストアイテムを生成（インデントで見出しレベルを表現）
				const indentStyle = tagName === 'h3' ? 'margin-left: 15px;' : (tagName === 'h4' ? 'margin-left: 30px;' : '');
				const $li = $(`
					<li style="${indentStyle} margin-bottom: 6px;">
						<label>
							<input type="checkbox" class="p2p-heading-checkbox" value="${index}">
							<span class="p2p-badge" style="font-size: 9px; background: #eee; padding: 2px 4px; border-radius: 3px; text-transform: uppercase;">${tagName}</span>
							${text}
						</label>
					</li>
				`);
				$headingList.append($li);
			}
		});

		if (scrapedHeadings.length === 0) {
			alert('記事内に見出し（H2, H3, H4）が見つかりませんでした。');
			$headingWrapper.hide();
			$generateBtn.prop('disabled', true);
		} else {
			$headingWrapper.slideDown();
			$canvasStatus.text('見出し選択待ち');
		}
	});

	/**
	 * 2. チェックボックスの選択状態を監視（生成ボタンの活性/非活性）
	 */
	$headingList.on('change', '.p2p-heading-checkbox', function() {
		const hasChecked = $('.p2p-heading-checkbox:checked').length > 0;
		$generateBtn.prop('disabled', !hasChecked);
	});

	/**
	 * 3. 「動画を生成する」ボタン押下時の処理
	 */
	$generateBtn.on('click', function() {
		// 選択された見出しのデータを集計
		const selectedHeadings = [];
		$('.p2p-heading-checkbox:checked').each(function() {
			const index = parseInt($(this).val(), 10);
			selectedHeadings.push(scrapedHeadings[index]);
		});

		if (selectedHeadings.length === 0) return;

		// UIの状態を「生成中」にする
		$generateBtn.prop('disabled', true).text('動画を生成中...');
		$canvasStatus.text('レンダリング中...');
		$resultArea.hide();

		// 【重要】ここで別ファイル（video-creator.js）に定義するグローバル関数を呼び出す
		if (typeof p2pCreateVideo === 'function') {
			p2pCreateVideo(selectedHeadings, p2pData.thumbnailUrl, p2pData.postTitle)
				.then(function(videoBlob) {
					// 生成完了後の処理
					const videoUrl = URL.createObjectURL(videoBlob);
					$downloadLink.attr('href', videoUrl);

					// ボタンの復元と結果エリアの表示
					$generateBtn.prop('disabled', false).text('動画を生成する');
					$canvasStatus.text('生成完了！');
					$resultArea.slideDown();
				})
				.catch(function(error) {
					console.error('Video creation failed:', error);
					alert('動画の生成に失敗しました。ブラウザのコンソールを確認してください。');
					$generateBtn.prop('disabled', false).text('動画を生成する');
					$canvasStatus.text('エラー発生');
				});
		} else {
			alert('動画生成エンジンが見つかりません。');
			$generateBtn.prop('disabled', false).text('動画を生成する');
		}
	});

	/**
	 * 4. SNS投稿用文面のコピー機能
	 */
	$shareTextBtn.on('click', function() {
		// コピペする定型文の組み立て
		const shareText = `ブログを更新しました！\n\n【${p2pData.postTitle}】\n${p2pData.permalink}\n\n#ブログ初心者 #TikTok #Shorts #YouTubeショート`;

		// クリップボードへコピー（モダンブラウザ対応）
		navigator.clipboard.writeText(shareText).then(function() {
			const originalText = $shareTextBtn.html();
			$shareTextBtn.html('<span class="dashicons dashicons-yes" style="vertical-align: middle; margin-top: -3px;"></span> コピーしました！');
			setTimeout(function() {
				$shareTextBtn.html(originalText);
			}, 2000);
		}).catch(function(err) {
			console.error('Could not copy text: ', err);
			alert('コピーに失敗しました。お手数ですが手動でコピーしてください。');
		});
	});
});