from unittest.mock import patch
from codegraph.scanner import walk_files


def test_scanner_skips_file_symlinks_before_reading_them(tmp_path):
    project = tmp_path / 'project'
    project.mkdir()
    target = project / 'link.py'
    target.write_text('def secret(): pass\n', encoding='utf-8')
    with patch('codegraph.scanner.os.path.islink', side_effect=lambda path: str(path) == str(target)):
        assert list(walk_files(str(project))) == []
