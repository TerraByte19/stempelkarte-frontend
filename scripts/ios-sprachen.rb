# Haengt die Sprachdateien (InfoPlist.strings in de/en/ar/tr) ins
# Xcode-Projekt. Laeuft auf Codemagic vor dem Build (codemagic.yaml), weil es
# ohne Mac kein Xcode gibt. Darf mehrfach laufen.
require 'xcodeproj'

SPRACHEN = %w[de en ar tr].freeze
projekt = Xcodeproj::Project.open('ios/App/App.xcodeproj')
ziel = projekt.targets.find { |t| t.name == 'App' } or abort('Ziel App fehlt')
gruppe = projekt.main_group.find_subpath('App', false) or abort('Gruppe App fehlt')

variante = gruppe.children.find { |c| c.display_name == 'InfoPlist.strings' }
unless variante
  variante = gruppe.new_variant_group('InfoPlist.strings')
  ziel.resources_build_phase.add_file_reference(variante)
end
SPRACHEN.each do |sprache|
  pfad = "#{sprache}.lproj/InfoPlist.strings"
  next if variante.children.any? { |c| c.path == pfad }
  ref = variante.new_reference(pfad)
  ref.name = sprache
  ref.last_known_file_type = 'text.plist.strings'
end
projekt.root_object.known_regions = (projekt.root_object.known_regions | SPRACHEN | ['Base'])
projekt.save
puts "Sprachen im Projekt: #{SPRACHEN.join(', ')}"
