<?php
/**
 * PostToPod - Admin Metabox (Full Version)
 *
 * @package PostToPod
 */

// 直接アクセスを禁止
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * すべての投稿タイプに対してメタボックスを登録
 */
if ( ! function_exists( 'p2p_add_video_metabox' ) ) {
    function p2p_add_video_metabox() {
        // 現在有効なすべての投稿タイプ（post, page, カスタム投稿タイプなど）を取得
        $post_types = get_post_types( array( 'public' => true ), 'names' );

        foreach ( $post_types as $post_type ) {
            add_meta_box(
                'p2p_video_creator_box',          // メタボックスのID
                'PostToPod - ショート動画生成',    // メタボックスのタイトル
                'p2p_render_video_metabox_html',  // HTMLを出力するコールバック関数
                $post_type,                       // ループで全投稿タイプに割り当て
                'side',                           // 表示位置（右側サイドバー）
                'default'                         // 表示の優先度
            );
        }
    }
}
add_action( 'add_meta_boxes', 'p2p_add_video_metabox' );

/**
 * メタボックスのHTMLレンダリング
 */
if ( ! function_exists( 'p2p_render_video_metabox_html' ) ) {
    function p2p_render_video_metabox_html( $post ) {
        ?>
        <div class="p2p-metabox-wrapper" style="padding: 5px 0;">

            <div class="p2p-section p2p-scan-section" style="margin-bottom: 15px;">
                <button type="button" id="p2p-scan-btn" class="button button-primary button-large" style="width: 100%; text-align: center; height: 40px; line-height: 38px;">
                    <span class="dashicons dashicons-search" style="vertical-align: middle; margin-top: -18px; font-size: 18px; width: 18px; height: 18px;"></span> 記事の見出しをスキャン
                </button>
				<p style="font-size: 75%;">※見出しの取得にはエディターにフォーカスをセットしてください。</p>

                <div id="p2p-heading-list-wrapper" style="display: none; max-height: 180px; overflow-y: auto; border: 1px solid #ccd0d4; padding: 10px; background: #fff; margin-top: 12px; border-radius: 3px;">
                    <p class="description" style="margin: 0 0 8px 0; font-weight: bold; color: #50575e;">動画に採用する見出しを選択：</p>
                    <ul id="p2p-heading-list" style="margin: 0; padding: 0; list-style: none;">
                        </ul>
                </div>
            </div>

            <div class="p2p-section p2p-bgm-section" style="margin-bottom: 15px; border-top: 1px solid #eee; padding-top: 12px;">
                <label for="p2p-bgm-select" style="font-weight: bold; display: block; margin-bottom: 6px; color: #23282d;">
                    <span class="dashicons dashicons-format-audio" style="vertical-align: middle; margin-top: -3px; font-size: 16px; width: 16px;"></span> BGMの選択:
                </label>
                <select id="p2p-bgm-select" style="width: 100%; height: 30px;">
                    <option value="machikado_2.mp3">🎵 街角の風景 (お洒落・日常)</option>
                    <option value="maneuvering_signal.mp3">⚡ Maneuvering_Signal (ビジネス・解説)</option>
                    <option value="sky_blue_pop.mp3">🎉 Sky Blue Pop (賑やか・トレンド)</option>
                    <option value="none">❌ BGMなし（無音動画）</option>
                </select>
				<p style="font-size: 75%;">※音源素材：© DOVA-SYNDROME</p>
            </div>

            <div class="p2p-section p2p-preview-section" style="margin-bottom: 15px; text-align: center; border-top: 1px solid #eee; padding-top: 12px;">
                <div class="p2p-phone-frame" style="position: relative; width: 160px; height: 284px; margin: 0 auto; border: 6px solid #1d2327; border-radius: 16px; background: #000; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.12);">
                    <canvas id="p2p-video-canvas" width="1080" height="1920" style="width: 100%; height: 100%; display: block; background: #2c3338;"></canvas>

                    <div id="p2p-canvas-status" style="position: absolute; bottom: 8px; left: 0; width: 100%; color: #fff; font-size: 10px; text-shadow: 1px 1px 2px #000; pointer-events: none; text-align: center; font-family: sans-serif;">
                        Ready
                    </div>
                </div>
            </div>

            <div class="p2p-section p2p-action-section" style="border-top: 1px solid #eee; padding-top: 12px;">
                <button type="button" id="p2p-generate-btn" class="button button-secondary button-large" style="width: 100%; text-align: center; height: 40px; line-height: 38px; font-weight: bold;" disabled>
                    動画を生成する
                </button>

                <div id="p2p-result-area" style="display: none; margin-top: 12px;">
                    <a id="p2p-download-link" href="#" class="button button-primary button-large" style="width: 100%; text-align: center; height: 40px; line-height: 38px; margin-bottom: 8px; background: #46b450; border-color: #349a3b; box-shadow: 0 1px 0 #2b8232; text-shadow: none;" download="post-to-pod.mp4">
                        <span class="dashicons dashicons-download" style="vertical-align: middle; margin-top: -14px; font-size: 18px; width: 18px; height: 18px;"></span> 動画を保存 (MP4)
                    </a>

                    <button type="button" id="p2p-share-text-btn" class="button" style="width: 100%; text-align: center; height: 32px; line-height: 30px;">
                        <span class="dashicons dashicons-share" style="vertical-align: middle; margin-top: -22px;"></span> SNS投稿用文面をコピー
                    </button>
                </div>
            </div>

        </div>
        <?php
    }
}