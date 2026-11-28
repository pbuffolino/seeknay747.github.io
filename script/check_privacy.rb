#!/usr/bin/env ruby
# frozen_string_literal: true

# Local guard for a PUBLIC repository: stops the things that are easy to leak by
# accident. It is a tripwire, not a review; read the diff before every push.
#   1. `email:` in _config.yml stays blank.
#   2. No email address in site sources (sample addresses on example domains are fine).
#   3. No GPS position in the EXIF data of a JPEG, or in the metadata of a video, under assets/.

require "yaml"

ROOT = File.expand_path("..", __dir__)
errors = []

config = YAML.safe_load(File.read(File.join(ROOT, "_config.yml"))) || {}
errors << "_config.yml: `email:` must stay blank" unless config["email"].to_s.strip.empty?

EMAIL = /[A-Z0-9._%+-]+@(?:[A-Z0-9-]+\.)+[A-Z]{2,}/i
SAMPLE = /@(?:example\.(?:com|org|net)|contoso\.com|fabrikam\.com)\z/i
sources = Dir.glob(File.join(ROOT, "{_posts,_pages,_data,_layouts,_includes}/**/*.{md,markdown,html,yml,json}")) +
          %w[index.html _config.yml search.json llms.txt].map { |f| File.join(ROOT, f) }
sources.select { |f| File.file?(f) }.each do |path|
  next if File.basename(path) == "sprite.html"
  File.read(path, encoding: "UTF-8").scan(EMAIL).uniq.reject { |m| m =~ SAMPLE }.each do |found|
    errors << "#{path.sub("#{ROOT}/", '')}: contains an email address (#{found})"
  end
end

# True when a JPEG's EXIF block has a GPS section (tag 0x8825 in the first directory).
def gps?(bytes)
  at = bytes.index("Exif\x00\x00".b) or return false
  tiff = bytes[(at + 6)..]
  short, long = tiff.start_with?("II") ? %w[v V] : %w[n N]
  dir = tiff[4, 4].unpack1(long)
  count = tiff[dir, 2].unpack1(short)
  count.times.any? { |i| tiff[dir + 2 + i * 12, 2].unpack1(short) == 0x8825 }
rescue StandardError
  true # an EXIF block that cannot be read is treated as a finding
end

Dir.glob(File.join(ROOT, "assets/**/*.{jpg,jpeg,JPG,JPEG}")).each do |path|
  errors << "#{path.sub("#{ROOT}/", '')}: EXIF data includes a GPS position; strip the metadata" if gps?(File.binread(path))
end

# Phone videos store the position in a "(c)xyz" or ISO 6709 location atom.
Dir.glob(File.join(ROOT, "assets/**/*.{mp4,mov,m4v,MP4,MOV}")).each do |path|
  bytes = File.binread(path)
  if bytes.include?("\xA9xyz".b) || bytes.include?("com.apple.quicktime.location".b)
    errors << "#{path.sub("#{ROOT}/", '')}: video metadata includes a location; re-encode with -map_metadata -1"
  end
end

if errors.empty?
  puts "Privacy check passed."
else
  warn "Privacy check FAILED:"
  errors.each { |e| warn "  - #{e}" }
  exit 1
end
