source "https://rubygems.org"

gem "github-pages", "= 232", group: :jekyll_plugins

gem "tzinfo-data"
gem "wdm", "~> 0.1.0" if Gem.win_platform?

# The plugins in _config.yml (jekyll-sitemap, jekyll-feed, jemoji) ship with github-pages.

gem "webrick", "~> 1.9"

# Local validation: link/image/HTML checks against the built _site.
# Not used by the GitHub Pages build (Pages ignores non-whitelisted gems).
group :test do
  gem "html-proofer", "~> 5.0"
end
