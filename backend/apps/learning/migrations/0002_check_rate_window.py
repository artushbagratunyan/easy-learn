from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('learning', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='CheckRateWindow',
            fields=[
                ('peer', models.CharField(max_length=45, primary_key=True, serialize=False)),
                ('timestamps', models.JSONField()),
                ('expires_at', models.FloatField(db_index=True)),
            ],
        ),
    ]
