FROM php:8.2-apache

# Install ekstensi PHP yang dibutuhkan dan aktifkan mod_rewrite Apache
RUN docker-php-ext-install -j$(nproc) mysqli pdo pdo_mysql \
    && a2enmod rewrite

# Set zona waktu default PHP ke Asia/Jakarta (WIB) dan batas upload minimal 8M/16M (lampiran surat max 2MB)
RUN { \
      echo "date.timezone=Asia/Jakarta"; \
      echo "upload_max_filesize=8M"; \
      echo "post_max_size=10M"; \
    } > /usr/local/etc/php/conf.d/capsule-letter.ini

WORKDIR /var/www/html

# Salin source code project ke web root Apache
COPY . /var/www/html/

# Pastikan folder upload ada dan bisa ditulis oleh user Apache (www-data)
RUN mkdir -p /var/www/html/resources/uploads \
    && chown -R www-data:www-data /var/www/html