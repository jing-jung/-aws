# deploy.ps1 - upload the "site" folder to an Amazon S3 static website.
# Safe to run again: bucket settings are applied each time and only changed files are uploaded.

$region = "us-east-1"

# Use the AWS CLI even if it was installed after Kiro started.
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
  $env:Path += ";C:\Program Files\Amazon\AWSCLIV2"
}

function Check($name) {
  if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: $name"; exit 1 }
  Write-Host "ok: $name"
}

if (-not (Test-Path "site\index.html")) {
  Write-Host "STOP: site\index.html not found. Run this in the galaga-game folder."
  exit 1
}

# One bucket per seat: kiro-galaga-<account id>-<computer name>
$account = aws sts get-caller-identity --query Account --output text --region $region
if (-not $account) {
  Write-Host "STOP: this PC has no AWS permission."
  exit 1
}
$bucket = "kiro-galaga-$account-" + $env:COMPUTERNAME.ToLower()

# 1) Bucket (created only the first time)
aws s3api head-bucket --bucket $bucket --region $region 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  aws s3api create-bucket --bucket $bucket --region $region --no-cli-pager | Out-Null
}
Check "bucket $bucket"

# 2) Let this bucket have a public-read policy
aws s3api put-public-access-block --bucket $bucket --region $region --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false"
Check "allow a public-read bucket policy"

# 3) Anyone may read the files (read only)
$policy = '{"Version":"2012-10-17","Statement":[{"Sid":"PublicReadGameFiles","Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::' + $bucket + '/*"}]}'
$policyFile = Join-Path $env:TEMP "kiro-galaga-policy.json"
Set-Content -Path $policyFile -Value $policy -Encoding ascii
$applied = $false
foreach ($attempt in 1..5) {
  aws s3api put-bucket-policy --bucket $bucket --region $region --policy "file://$policyFile"
  if ($LASTEXITCODE -eq 0) { $applied = $true; break }
  Start-Sleep -Seconds 3
}
if (-not $applied) { Write-Host "FAILED: public-read bucket policy"; exit 1 }
Write-Host "ok: public-read bucket policy"

# 4) Turn on static website hosting
aws s3 website "s3://$bucket/" --index-document index.html --region $region
Check "static website hosting"

# 5) Upload the site folder (files removed from site are removed from the bucket too)
aws s3 sync site "s3://$bucket/" --delete --region $region --no-cli-pager
Check "upload site folder"

Write-Host ""
Write-Host "GAME URL: http://$bucket.s3-website-$region.amazonaws.com"