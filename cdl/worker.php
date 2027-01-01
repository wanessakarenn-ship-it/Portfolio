<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/bootstrap.php';
require_once __DIR__.'/news.php';
umask(0077);
if(!config('enabled'))exit(1);
$sent=news_work(25);
$pruned=news_prune();
cdl_q("DELETE FROM cdl_limits WHERE expires_at<NOW() LIMIT 1000");
cdl_q("DELETE FROM cdl_challenges WHERE expires_at<NOW()-INTERVAL 1 DAY LIMIT 500");
cdl_q("DELETE FROM cdl_sessions WHERE expires_at<NOW()-INTERVAL 1 DAY LIMIT 500");
echo json_encode(['queue'=>$sent,'retention'=>$pruned],JSON_THROW_ON_ERROR)."\n";
