COCOAPODS_VERSION ?= 1.17.0

.PHONY: setup
setup:
	rbenv install -s
	rbenv rehash
	rbenv exec gem install bundler
	rbenv exec gem install cocoapods -v $(COCOAPODS_VERSION)
	rbenv rehash
	@if [ -f Gemfile ]; then \
		rbenv exec bundle install; \
	else \
		echo "Gemfile がないので bundle install は省略しました"; \
	fi
