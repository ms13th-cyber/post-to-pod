<?php
/**
 * Plugin Name:			Post To Pod
 * Plugin URI:			https://github.com/ms13th-cyber/post-to-pod
 * Description:			1クリックでブログ記事を縦型ショート動画に変換します。クラシックエディター向けに設計されています。
 * Version:				1.0.0
 * Tested up to: 		7.0.0
 * Requires PHP: 		8.3.23
 * Author:				masato shibuya (Image-box Co., Ltd.)
 * Author URI:			https://github.com/ms13th-cyber
 * License:				GPL-2.0+
 * Text Domain:			post-to-pod
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'P2P_VERSION', '1.0.0' );
define( 'P2P_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'P2P_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

// メタボックスの読み込み（is_adminなら無条件で読み込んで、表示側で制御する）
if ( is_admin() ) {
	require_once P2P_PLUGIN_DIR . 'includes/admin-metabox.php';
}

/**
 * 管理画面に必要なスクリプト・スタイルの読み込み
 */
if ( ! function_exists( 'p2p_enqueue_admin_assets' ) ) {
	function p2p_enqueue_admin_assets( $hook ) {
		// 投稿編集（post.php）と新規作成（post-new.php）のときだけ読み込む
		if ( $hook !== 'post.php' && $hook !== 'post-new.php' ) {
			return;
		}

		// CSSの読み込み
		wp_enqueue_style( 'p2p-admin-style', P2P_PLUGIN_URL . 'assets/css/admin-style.css', array(), P2P_VERSION );

		// コア動画エンジン
		wp_enqueue_script( 'p2p-video-creator', P2P_PLUGIN_URL . 'assets/js/video-creator.js', array(), P2P_VERSION, true );

		// エディタ制御UI
		wp_enqueue_script( 'p2p-admin-script', P2P_PLUGIN_URL . 'assets/js/admin-script.js', array( 'jquery', 'p2p-video-creator' ), P2P_VERSION, true );

		// JS側へデータを渡す（安全のためにグローバル変数から遅延取得）
		$post_id = isset($_GET['post']) ? intval($_GET['post']) : 0;
		$thumbnail_id  = $post_id ? get_post_thumbnail_id( $post_id ) : 0;
		$thumbnail_url = $thumbnail_id ? wp_get_attachment_image_url( $thumbnail_id, 'large' ) : '';

		wp_localize_script( 'p2p-admin-script', 'p2pData', array(
			'ajaxUrl'      => admin_url( 'admin-ajax.php' ),
			'postTitle'    => $post_id ? get_the_title( $post_id ) : '',
			'permalink'    => $post_id ? get_permalink( $post_id ) : '',
			'thumbnailUrl' => $thumbnail_url,
			'pluginUrl'    => P2P_PLUGIN_URL,
		) );
	}
}
add_action( 'admin_enqueue_scripts', 'p2p_enqueue_admin_assets' );


require_once __DIR__ . '/plugin-update-checker/plugin-update-checker.php';

$updateChecker = \YahnisElsts\PluginUpdateChecker\v5\PucFactory::buildUpdateChecker(
	'https://github.com/ms13th-cyber/post-to-pod/',
	__FILE__,
	'post-to-pod'
);

$updateChecker->setBranch('main');