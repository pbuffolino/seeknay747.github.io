#!/usr/bin/env ruby
# frozen_string_literal: true

# Local guard: every published post in _posts/ must have the required front matter.
# Keeps listings, SEO, and archives from silently breaking.

require "yaml"
require "date"

REQUIRED = %w[title date categories tags excerpt].freeze
POSTS_DIR = File.expand_path("../_posts", __dir__)
# Tagging: which side of the site a post shows on, and its topic lanes.
SIDES = %w[work personal both].freeze
TOPICS = YAML.safe_load(File.read(File.expand_path("../_data/topics.yml", __dir__))).map { |t| t["id"] }.freeze

errors = []

# Data files: lists and links are placed with the same tag, plus the single-view forms.
DATA_SIDES = (SIDES + %w[work-only personal-only combined-only]).freeze
check_sides = lambda do |node, file|
  case node
  when Array then node.each { |n| check_sides.call(n, file) }
  when Hash
    side = node["side"]
    unless side.nil? || DATA_SIDES.include?(side)
      errors << "#{file}: side must be one of #{DATA_SIDES.join(', ')} (got '#{side}')"
    end
    url = node["url"]
    unless url.nil? || url.to_s =~ %r{\A(https://|/)[^\s"'<>]*\z}
      errors << "#{file}: url must be an https:// address or a site path (got '#{url}')"
    end
    node.each_value { |v| check_sides.call(v, file) }
  end
end
%w[now.yml links.yml].each do |file|
  check_sides.call(YAML.safe_load(File.read(File.expand_path("../_data/#{file}", __dir__))), "_data/#{file}")
end

Dir.glob(File.join(POSTS_DIR, "*.{md,markdown}")).sort.each do |path|
  name = File.basename(path)
  raw = File.read(path)

  unless raw.start_with?("---")
    errors << "#{name}: missing YAML front matter block"
    next
  end

  # Front matter is between the first two '---' lines.
  parts = raw.split(/^---\s*$/, 3)
  front = parts[1]
  if front.nil? || front.strip.empty?
    errors << "#{name}: empty front matter"
    next
  end

  begin
    data = YAML.safe_load(front, permitted_classes: [Date, Time], aliases: true) || {}
  rescue Psych::SyntaxError => e
    errors << "#{name}: invalid YAML front matter (#{e.message})"
    next
  end

  side = data["side"]
  unless side.nil? || SIDES.include?(side)
    errors << "#{name}: side must be one of #{SIDES.join(', ')} (got '#{side}')"
  end
  topics = data["topics"]
  unless topics.nil?
    if !topics.is_a?(Array)
      errors << "#{name}: topics must be a list of ids from _data/topics.yml"
    else
      (topics - TOPICS).each { |t| errors << "#{name}: unknown topic '#{t}' (add it to _data/topics.yml)" }
    end
  end

  # Link previews: every post needs its card (ruby script/share-images.rb makes it).
  unless data["image"] || File.exist?(File.expand_path("../assets/images/share/#{File.basename(path, '.*')}.png", __dir__))
    errors << "#{name}: no link-preview image; run `ruby script/share-images.rb`"
  end

  # Posts are published without a code review, so they may not carry script.
  body = parts[2].to_s
  {
    "a <script> tag" => /<script/i,
    "an <iframe> (use the youtube include)" => /<iframe/i,
    "an inline event handler" => /<[a-z][^>]*\son[a-z]+\s*=/i,
    "a javascript: link" => /javascript:/i
  }.each { |what, pattern| errors << "#{name}: contains #{what}" if body =~ pattern }

  REQUIRED.each do |key|
    value = data[key]
    if value.nil? || (value.respond_to?(:empty?) && value.empty?)
      errors << "#{name}: missing or empty required key '#{key}'"
    end
  end
end

if errors.empty?
  puts "Front matter check passed for all posts in _posts/."
  exit 0
else
  warn "Front matter check FAILED:"
  errors.each { |e| warn "  - #{e}" }
  exit 1
end
