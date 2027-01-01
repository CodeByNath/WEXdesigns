<?php
/**
 * Every page of the website. A place that nothing was brought to stays empty: the shell never prints a page's own content, as only the host knows
 * whether it is public.
 */
if (!defined('ABSPATH')) {
    exit;
}
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php do_action('wex_shell_place_header'); ?>
<main id="content" data-wex-shell="1.0.0">
<?php if (apply_filters('wex_shell_shows_title', false) === true) : ?>
  <h1><?php echo esc_html(get_bloginfo('name')); ?></h1>
<?php endif; ?>
<?php do_action('wex_shell_place_main'); ?>
</main>
<?php do_action('wex_shell_place_footer'); ?>
<?php wp_footer(); ?>
</body>
</html>
