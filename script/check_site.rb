#!/usr/bin/env ruby
# frozen_string_literal: true

# Local guard for things a build cannot catch: the stylesheet's colour rules and
# the parts every built page must have. Reads files only.
# Usage: ruby script/check_site.rb [built site folder, default _site]

ROOT = File.expand_path("..", __dir__)
SITE = File.expand_path(ARGV[0] || "_site", ROOT)
errors = []

# --- Stylesheet -----------------------------------------------------------
css = File.read(File.join(ROOT, "assets/css/site.css"))
block = lambda do |opening|
  start = css.index(opening) or next nil
  css[start + opening.size...css.index("}", start)].split(";").map(&:strip).reject(&:empty?).sort
end
system_dark = block.call(':root:not([data-theme="light"]) {')
chosen_dark = block.call(':root[data-theme="dark"] {')
if system_dark.nil? || chosen_dark.nil?
  errors << "site.css: a dark colour block is missing"
elsif system_dark != chosen_dark
  errors << "site.css: the two dark colour blocks differ: #{((system_dark - chosen_dark) + (chosen_dark - system_dark)).join(', ')}"
end

# Colours belong in the token blocks, so both themes get them.
tokens_end = css.index("/* 2. Base")
css[tokens_end..].each_line.with_index(css[0...tokens_end].count("\n") + 1) do |line, number|
  errors << "site.css:#{number}: fixed colour outside the tokens: #{line.strip}" if line =~ /:[^;{]*#\h{3,8}\b/
end

# --- Built pages ----------------------------------------------------------
pages = Dir.glob(File.join(SITE, "**/*.html"))
errors << "no built pages in #{SITE}; build the site first" if pages.empty?
pages.sort.each do |path|
  html = File.read(path)
  next unless html.include?("<html")   # redirects and fragments
  name = path.sub("#{SITE}/", "")
  fail_page = ->(message) { errors << "#{name}: #{message}" }

  fail_page.call("needs exactly one h1 (has #{html.scan(/<h1[\s>]/).size})") unless html.scan(/<h1[\s>]/).size == 1
  fail_page.call("the light/dark button is missing") unless html.include?("data-theme-toggle")
  fail_page.call("the cookie choice is missing") unless html.include?("data-consent")
  theme = html.index("localStorage.getItem('theme')")
  sheet = html.index('rel="stylesheet"')
  fail_page.call("the saved theme must be applied before the stylesheet") unless theme && sheet && theme < sheet
  html.scan(/<script[^>]+src="(https?:[^"]+)"/).flatten.each { |src| fail_page.call("loads an outside script: #{src}") }

  next unless html.include?('class="wrap inset arthead"')   # the rest is for posts
  fail_page.call("the Top link is missing") unless html.include?("data-totop")
  sections = html.scan(/<h2 id="(?!h-)/).size
  fail_page.call("has #{sections} sections, so the contents list should be #{sections > 2 ? 'present' : 'absent'}") unless html.include?("data-toc") == (sections > 2)
end

if errors.empty?
  puts "Site checks passed (#{pages.size} pages)."
else
  warn errors.join("\n")
  abort "Site checks failed: #{errors.size} problem(s)."
end
