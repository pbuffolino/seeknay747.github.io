#!/usr/bin/env ruby
# frozen_string_literal: true

# Makes the link-preview image (1200x630) for every post that lacks one, plus the
# site-wide default. Run from anywhere:  ruby script/share-images.rb [--force]
#
# Output: assets/images/share/<post file name>.png, picked up by _includes/head.html.
# Needs Google Chrome (set CHROME to another Chromium binary if needed). It renders
# script/share-card.html from disk; nothing is fetched from the network.

require "yaml"
require "date"
require "json"
require "erb"
require "tmpdir"

ROOT = File.expand_path("..", __dir__)
OUT = File.join(ROOT, "assets/images/share")
CHROME = ENV["CHROME"] || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
abort "Chrome not found at #{CHROME}. Set CHROME to a Chromium binary." unless File.executable?(CHROME)

labels = YAML.load_file(File.join(ROOT, "_data/topics.yml")).map { |t| [t["id"], t["label"]] }.to_h
me = YAML.load_file(File.join(ROOT, "_data/profile.yml"))
sides = [["name", "photo", "pat"], ["handle", "avatar", "seeknay"]].map do |name, picture, view|
  { "name" => me[name], "picture" => me[picture], "role" => me["views"][view]["role"] }
end
cards = { "default" => { "sides" => sides, "kicker" => "Identity, careers, AI and everything else" } }
Dir.glob(File.join(ROOT, "_posts/*.{md,markdown}")).sort.each do |path|
  front = File.read(path).split(/^---\s*$/, 3)[1]
  abort "#{File.basename(path)}: no front matter" if front.nil?
  data = YAML.safe_load(front, permitted_classes: [Date, Time]) || {}
  kicker = Array(data["topics"]).map { |id| labels[id] }.compact.join("  ·  ")
  cards[File.basename(path, ".*")] = { "title" => data["title"].to_s, "kicker" => kicker }
end

force = ARGV.include?("--force")
made = 0
Dir.mkdir(OUT) unless Dir.exist?(OUT)
Dir.mktmpdir("share-card") do |profile|
  cards.each do |name, card|
    png = File.join(OUT, "#{name}.png")
    next if File.exist?(png) && !force
    url = "file://#{File.join(ROOT, 'script/share-card.html')}##{ERB::Util.url_encode(JSON.generate(card))}"
    ok = system(CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                "--user-data-dir=#{profile}", "--window-size=1200,630", "--virtual-time-budget=2000",
                "--screenshot=#{png}", url, out: File::NULL, err: File::NULL)
    abort "Chrome failed to render #{name}" unless ok && File.exist?(png)
    made += 1
    puts "made #{png.sub("#{ROOT}/", '')}"
  end
end
puts "#{made} image(s) made, #{cards.size - made} already present."
